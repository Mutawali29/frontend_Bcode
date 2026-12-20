import { useState, useEffect } from "react";
import api from "../lib/api";
import { FaCoins, FaUserCog, FaSearch, FaPlus } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import { useUser } from "../context/UserContext";

const AdminCoinsManagement = () => {
    const navigate = useNavigate();
    const { user } = useUser();
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedUser, setSelectedUser] = useState(null);
    const [coinAmount, setCoinAmount] = useState(1);
    const [successMessage, setSuccessMessage] = useState("");

    // Check if current user is admin on component mount
    useEffect(() => {
        if (!user || user.role !== "admin") {
            navigate("/dashboard");
        } else {
            fetchUsers();
        }
    }, [user, navigate]);

    // Fetch all users
    const fetchUsers = async () => {
        setLoading(true);
        try {
            const response = await api.get("/admin/users");
            setUsers(response.data);
        } catch (error) {
            console.error("Error fetching users:", error);
            setError("Unable to load user records");
        } finally {
            setLoading(false);
        }
    };

    // Handle adding coins to a user
    const handleAddCoins = async () => {
        if (!selectedUser || coinAmount < 1) return;

        try {
            await api.post("/admin/add-coins", {
                userId: selectedUser.id,
                amount: parseInt(coinAmount, 10)
            });
            
            // Update the user in the local state
            setUsers(users.map(u => {
                if (u.id === selectedUser.id) {
                    return {...u, coins: u.coins + parseInt(coinAmount)};
                }
                return u;
            }));
            
            setSuccessMessage(`Added ${coinAmount} credits to ${selectedUser.username}`);
            setTimeout(() => setSuccessMessage(""), 3000);
        } catch (error) {
            console.error("Error adding coins:", error);
            setError("Unable to add credits");
            setTimeout(() => setError(""), 3000);
        }
    };

    // Filter users based on search term
    const filteredUsers = users.filter(user => 
        user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="workspace-admin-coins mx-auto max-w-6xl space-y-6">
            <div className="workspace-admin-coins-panel rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
                    <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center">
                            <FaUserCog className="text-blue-500 text-3xl mr-3" />
                            <div><h1 className="text-2xl font-bold">User Credits</h1><p className="mt-1 text-sm text-slate-500">Manage credit balances for workspace users.</p></div>
                        </div>
                        <button 
                            onClick={() => navigate("/dashboard")}
                            className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                        >
                            Back to dashboard
                        </button>
                    </div>

                    {/* Search bar */}
                    <div className="relative mb-6">
                        <FaSearch className="absolute left-3 top-3 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Search by username or email..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>

                    {/* Success/Error messages */}
                    {successMessage && (
                        <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-4">
                            {successMessage}
                        </div>
                    )}
                    {error && (
                        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
                            {error}
                        </div>
                    )}

                    {/* Users table */}
                    {loading ? (
                        <div className="text-center py-10">
                            <p className="text-gray-500">Loading user records...</p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="min-w-full bg-white border rounded-lg">
                                <thead>
                                    <tr>
                                        <th className="py-3 px-4 border-b text-left">Username</th>
                                        <th className="py-3 px-4 border-b text-left">Email</th>
                                        <th className="py-3 px-4 border-b text-center">Credits</th>
                                        <th className="py-3 px-4 border-b text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredUsers.length > 0 ? (
                                        filteredUsers.map((user) => (
                                            <tr key={user.id} className="hover:bg-gray-50">
                                                <td className="py-3 px-4 border-b">{user.username}</td>
                                                <td className="py-3 px-4 border-b">{user.email}</td>
                                                <td className="py-3 px-4 border-b text-center">
                                                    <span className="flex items-center justify-center">
                                                        <FaCoins className="text-yellow-500 mr-1" />
                                                        {user.coins || 0}
                                                    </span>
                                                </td>
                                                <td className="py-3 px-4 border-b text-right">
                                                    <button
                                                        onClick={() => setSelectedUser(user)}
                                                        className="bg-blue-500 text-white px-3 py-1 rounded hover:bg-blue-600"
                                                    >
                                                        Add credits
                                                    </button>
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan="4" className="py-6 text-center text-gray-500">
                                                No users match your search
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}
            </div>

                {/* Modal for adding coins */}
                {selectedUser && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
                        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
                            <h2 className="text-xl font-bold mb-4">Add credits for {selectedUser.username}</h2>
                            <p className="mb-4">Current credit balance: {selectedUser.coins || 0}</p>
                            
                            <div className="mb-4">
                                <label className="block text-gray-700 mb-2">Credit amount</label>
                                <div className="flex items-center">
                                    <FaCoins className="text-yellow-500 mr-2" />
                                    <input
                                        type="number"
                                        min="1"
                                        value={coinAmount}
                                        onChange={(e) => setCoinAmount(e.target.value)}
                                        className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>
                            </div>
                            
                            <div className="flex justify-end space-x-3">
                                <button
                                    onClick={() => setSelectedUser(null)}
                                    className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleAddCoins}
                                    className="inline-flex items-center rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
                                >
                                    <FaPlus className="mr-1" /> Add credits
                                </button>
                            </div>
                        </div>
                    </div>
                )}
        </div>
    );
};

export default AdminCoinsManagement;