import React, { createContext, useState, useContext, useEffect, useCallback } from "react";
import axios from "axios";

const UserContext = createContext(null);
const API_URL = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api").replace(/\/$/, "");

function parseJwt(token) {
  try {
    const payload = token.split(".")[1];
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const decoded = decodeURIComponent(atob(normalized).split("").map((character) => `%${(`00${character.charCodeAt(0).toString(16)}`).slice(-2)}`).join(""));
    return JSON.parse(decoded);
  } catch {
    return null;
  }
}

function authHeaders(token) {
  const raw = token || localStorage.getItem("token");
  return raw ? { Authorization: raw.startsWith("Bearer ") ? raw : `Bearer ${raw}` } : {};
}

export const UserProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [coins, setCoins] = useState(0);
  const [permissions, setPermissions] = useState([]);
  const [roleCodes, setRoleCodes] = useState([]);
  const [permissionsLoading, setPermissionsLoading] = useState(false);
  const [isLegacyAdmin, setIsLegacyAdmin] = useState(false);

  const fetchCoins = useCallback(async (token) => {
    try {
      const response = await axios.get(`${API_URL}/coins`, { headers: authHeaders(token) });
      setCoins(Number(response.data.coins || 0));
      return { success: true };
    } catch (error) {
      setCoins(0);
      if (error.response?.status !== 401) console.error("Error fetching coins:", error);
      return {
        success: false,
        status: error.response?.status,
        error: error.response?.data?.message || error.message,
      };
    }
  }, []);

  const fetchPermissions = useCallback(async (token) => {
    if (!token && !localStorage.getItem("token")) {
      setPermissions([]); setRoleCodes([]); setIsLegacyAdmin(false);
      return { success: false };
    }
    setPermissionsLoading(true);
    try {
      const response = await axios.get(`${API_URL}/access/me/permissions`, { headers: authHeaders(token) });
      const data = response.data?.data || {};
      setPermissions(Array.isArray(data.permissions) ? data.permissions : []);
      setRoleCodes(Array.isArray(data.roleCodes) ? data.roleCodes : []);
      setIsLegacyAdmin(Boolean(data.isLegacyAdmin));
      return { success: true };
    } catch (error) {
      // The existing administrator role remains supported by backend middleware.
      // A failed permission lookup must not silently grant permissions to normal users.
      setPermissions([]); setRoleCodes([]); setIsLegacyAdmin(false);
      if (error.response?.status !== 401) console.error("Error fetching permissions:", error);
      return {
        success: false,
        status: error.response?.status,
        error: error.response?.data?.message || error.message,
      };
    } finally {
      setPermissionsLoading(false);
    }
  }, []);

  const clearInvalidSession = useCallback(() => {
    localStorage.removeItem("token");
    setUser(null);
    setCoins(0);
    setPermissions([]);
    setRoleCodes([]);
    setIsLegacyAdmin(false);
    setPermissionsLoading(false);
  }, []);

  const fetchUserData = useCallback(async (token) => {
    try {
      const decoded = parseJwt(token);
      if (!decoded?.id) {
        localStorage.removeItem("token");
        setUser(null);
        setPermissions([]); setRoleCodes([]); setCoins(0);
        return;
      }
      setUser({
        id: decoded.id,
        username: decoded.username,
        email: decoded.email,
        avatar: decoded.avatar || null,
        role: decoded.role || "user",
      });
      const [coinResult, permissionResult] = await Promise.all([
        fetchCoins(token),
        fetchPermissions(token),
      ]);

      if (coinResult.status === 401 || permissionResult.status === 401) {
        clearInvalidSession();
      }
    } catch (error) {
      console.error("Error fetching user data:", error);
      localStorage.removeItem("token");
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [fetchCoins, fetchPermissions, clearInvalidSession]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) fetchUserData(token);
    else setLoading(false);
  }, [fetchUserData]);

  const loginUser = async (credentials) => {
    try {
      const response = await axios.post(`${API_URL}/login`, credentials);
      const { token, user: authenticatedUser } = response.data;
      localStorage.setItem("token", token);
      setUser({ ...authenticatedUser, role: authenticatedUser.role || "user" });
      const [coinResult, permissionResult] = await Promise.all([
        fetchCoins(token),
        fetchPermissions(token),
      ]);

      if (coinResult.status === 401 || permissionResult.status === 401) {
        clearInvalidSession();
        return {
          success: false,
          error: "Server menolak token login. Pastikan SECRET_KEY backend stabil dan frontend terhubung ke backend yang sama.",
        };
      }

      return { success: true };
    } catch (error) {
      console.error("Login error:", error);
      return { success: false, error: error.response?.data?.message || "Login gagal. Periksa kembali username/password." };
    }
  };

  const logoutUser = () => {
    clearInvalidSession();
  };

  const updateUser = (updatedUserData) => {
    setUser((previous) => ({ ...previous, ...updatedUserData }));
    return { success: true };
  };

  const changePassword = async ({ currentPassword, newPassword }) => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return { success: false, error: "Your session was not found. Please sign in again." };
      const response = await axios.post(`${API_URL}/change-password`, { currentPassword, newPassword }, { headers: authHeaders(token) });
      const nextToken = response.data?.token;
      if (!nextToken) return { success: false, error: "The server did not return a new session. Please sign in again." };
      localStorage.setItem("token", nextToken);
      setUser(response.data.user || user);
      await Promise.all([fetchCoins(nextToken), fetchPermissions(nextToken)]);
      return { success: true, message: response.data?.message || "Password updated." };
    } catch (error) {
      return { success: false, error: error.response?.data?.message || "Could not update the password." };
    }
  };

  const useCoin = async () => {
    if (!user || coins <= 0) return { success: false, message: "Koin tidak cukup!" };
    try {
      const response = await axios.post(`${API_URL}/use-coin`, {}, { headers: authHeaders() });
      setCoins(Number(response.data.coins || 0));
      return { success: true };
    } catch (error) {
      return { success: false, message: error.response?.data?.message || "Could not use a credit" };
    }
  };

  const addCoins = async (amount) => {
    try {
      const response = await axios.post(`${API_URL}/add-coins`, { amount }, { headers: authHeaders() });
      setCoins(Number(response.data.coins || 0));
      return { success: true };
    } catch (error) {
      return { success: false, message: error.response?.data?.message || "Could not add credits" };
    }
  };

  const updateUserProfile = async (formData) => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return { success: false, error: "Anda belum login!" };
      const response = await axios.post(`${API_URL}/update-profile`, formData, {
        headers: { ...authHeaders(token), "Content-Type": "multipart/form-data" },
      });
      setUser(response.data.user);
      localStorage.setItem("token", response.data.token);
      await fetchPermissions(response.data.token);
      return { success: true, message: response.data.message };
    } catch (error) {
      return { success: false, error: error.response?.data?.message || "Could not update your profile." };
    }
  };

  const isAdmin = useCallback(() => Boolean(user && String(user.role).toLowerCase() === "admin"), [user]);
  const hasPermission = useCallback((permissionCode) => isAdmin() || permissions.includes(permissionCode), [isAdmin, permissions]);
  const hasAnyPermission = useCallback((codes = []) => isAdmin() || codes.some((code) => permissions.includes(code)), [isAdmin, permissions]);

  const value = {
    user, loading, coins, permissions, roleCodes, permissionsLoading, isLegacyAdmin,
    loginUser, logoutUser, updateUser, changePassword, updateUserProfile,
    useCoin, addCoins, fetchCoins, fetchPermissions, refreshPermissions: fetchPermissions,
    isAdmin, hasPermission, hasAnyPermission,
  };

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
};

export const useUser = () => {
  const context = useContext(UserContext);
  if (!context) throw new Error("useUser must be used within a UserProvider");
  return context;
};
