import React, { useState, useRef, useEffect } from "react";
import { AiFillHome } from "react-icons/ai";
import { RiBarcodeLine } from "react-icons/ri";
import { FaSearch, FaUserCircle, FaSignOutAlt, FaCog, FaBars } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import { useUser } from "../context/UserContext";
import { useView } from "../context/ViewContext";

const Navbar = () => {
    const navigate = useNavigate();
    const { user, logoutUser } = useUser(); 
    const { activeView, setActiveView } = useView();
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const dropdownRef = useRef(null);
    
    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setDropdownOpen(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    const handleLogout = () => {
        logoutUser();
        localStorage.removeItem("token");
        navigate("/");
    };

    const handleProfileClick = () => {
        setActiveView("profilepage");
        setDropdownOpen(false);
        navigate("/profilepage");
    };

    if (!user) return null;

    return (
        <>
            {/* Navbar for mobile & desktop */}
            <div className="fixed top-0 left-0 right-0 bg-gray-100 shadow-md h-16 flex items-center px-6 z-20">
                <div className="flex items-center w-full justify-between">
                    {/* Hamburger menu button (only visible on mobile) */}
                    <button 
                        className="md:hidden text-gray-800 text-2xl" 
                        onClick={() => setSidebarOpen(!sidebarOpen)}
                    >
                        <FaBars />
                    </button>

                    {/* User profile section */}
                    <div className="relative" ref={dropdownRef}>
                        <div 
                            className="flex items-center space-x-3 cursor-pointer" 
                            onClick={() => setDropdownOpen(!dropdownOpen)}
                        >
                            <div className="flex flex-col items-end">
                                <p className="font-medium text-gray-800">{user.username}</p>
                                <p className="text-sm text-gray-500">{user.email}</p>
                            </div>
                            <div className="h-10 w-10 rounded-full bg-green-500 flex items-center justify-center text-white">
                                {user.avatar ? (
                                    <img 
                                        src={user.avatar} 
                                        alt="User avatar" 
                                        className="h-10 w-10 rounded-full object-cover"
                                    />
                                ) : (
                                    <FaUserCircle className="text-2xl" />
                                )}
                            </div>
                        </div>

                        {/* Dropdown menu */}
                        {dropdownOpen && (
                            <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg py-1 z-30">
                                <button 
                                    className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                                    onClick={handleProfileClick}
                                >
                                    <div className="flex items-center">
                                        <FaUserCircle className="mr-2" />
                                        Profile
                                    </div>
                                </button>
                                <button 
                                    className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                                    onClick={() => setDropdownOpen(false)}
                                >
                                    <div className="flex items-center">
                                        <FaCog className="mr-2" />
                                        Settings
                                    </div>
                                </button>
                                <hr className="my-1" />
                                <button 
                                    className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-gray-100"
                                    onClick={handleLogout}
                                >
                                    <div className="flex items-center">
                                        <FaSignOutAlt className="mr-2" />
                                        Logout
                                    </div>
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Sidebar (hidden on mobile, visible on desktop) */}
            <div className={`fixed top-0 left-0 h-screen bg-gray-800 p-6 transition-transform transform ${sidebarOpen ? "translate-x-0" : "-translate-x-full"} md:translate-x-0 z-30 w-64`}>
                <div className="flex justify-between items-center">
                    <p className="text-4xl text-white">B-Code</p>
                    {/* Close button (visible only on mobile) */}
                    <button 
                        className="md:hidden text-white text-2xl"
                        onClick={() => setSidebarOpen(false)}
                    >
                        ✖
                    </button>
                </div>

                <div className="flex flex-col mt-8">
                    <div 
                        className={`flex items-center space-x-4 cursor-pointer p-4 rounded-lg ${
                            activeView === "dashboard" ? "bg-gray-700" : "hover:bg-gray-700"
                        }`}
                        onClick={() => {
                            setActiveView("dashboard");
                            navigate("/dashboard");
                            setSidebarOpen(false);
                        }}
                    >
                        <AiFillHome className="text-3xl text-white" />
                        <p className="text-white text-xl font-medium">Dashboard</p>
                    </div>

                    <div 
                        className={`flex items-center space-x-4 cursor-pointer p-4 rounded-lg ${
                            activeView === "barcode" ? "bg-gray-700" : "hover:bg-gray-700"
                        }`}
                        onClick={() => {
                            setActiveView("barcode");
                            navigate("/barcode");
                            setSidebarOpen(false);
                        }}
                    >
                        <RiBarcodeLine className="text-3xl text-white" />
                        <p className="text-white text-xl font-medium">Barcode</p>
                    </div>

                    <div 
                        className={`flex items-center space-x-4 cursor-pointer p-4 rounded-lg ${
                            activeView === "filterImei" ? "bg-gray-700" : "hover:bg-gray-700"
                        }`}
                        onClick={() => {
                            setActiveView("filterImei");
                            navigate("/filterimei");
                            setSidebarOpen(false);
                        }}
                    >
                        <FaSearch className="text-3xl text-white" />
                        <p className="text-white text-xl font-medium">Filter IMEI</p>
                    </div>
                </div>
            </div>

            {/* Background overlay when sidebar is open on mobile */}
            {sidebarOpen && (
                <div 
                    className="fixed inset-0 bg-black opacity-50 md:hidden z-20"
                    onClick={() => setSidebarOpen(false)}
                ></div>
            )}
        </>
    );
};

export default Navbar;
