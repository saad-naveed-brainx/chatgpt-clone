import React, { useState, useEffect } from "react";
import { FaBars } from "react-icons/fa";
import { FiLogOut, FiUser, FiMessageSquare } from "react-icons/fi";
import NavCard from "./NavCard";
import { useSelector, useDispatch } from "react-redux";
import { logout } from "../redux/slices/AuthSlice";
import { api } from "../api/client";
import { useNavigate } from 'react-router-dom';
import { FiEdit } from "react-icons/fi";
import { fetchConversations } from "../redux/slices/ChatSlice";


const staticNavItems = [
  {
    path: "/",
    title: "New Chat",
    icon: FiEdit,
  },
];

export default function LeftSection() {
  const [isOpen, setIsOpen] = useState(false);
  const user = useSelector((state) => state.auth.user);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [isSignedOut, setIsSignedOut] = useState(false);
  const { conversations = [], isLoading, error } = useSelector((state) => state.chat);

  const navItems = [
    ...staticNavItems,
    ...conversations.map(conversation => ({
      path: `/c/${conversation._id}`,
      title: conversation.title,
      icon: FiMessageSquare,
    }))
  ];

  useEffect(() => {
    dispatch(fetchConversations())
  }, [user])

  useEffect(() => {
    if (!isSignedOut) return;

    const signOut = async () => {
      try {
        await api.post('/auth/sign-out');
        dispatch(logout());
        navigate('/')
      } catch (error) {
        console.error('Sign out error:', error)
        setIsSignedOut(false)
      }
    }
    signOut()
  }, [isSignedOut, navigate])

  const handleToggle = () => {
    setIsOpen(!isOpen);
  };
  return (
    <>
      <div className="flex-col items-center justify-between p-4 pt-10 h-full hidden sm:flex bg-black">
        <div className="flex flex-col items-center w-full pt-10 flex-1 overflow-hidden">
          <div className="flex flex-col items-center justify-center gap-4 mb-8">
            <div className="relative">
              <div className="rounded-full bg-white w-16 h-16 flex items-center justify-center shadow-lg">
                <FiUser className="text-black text-2xl" />
              </div>
              <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-green-500 rounded-full border-2 border-black"></div>
            </div>
            <div className="text-center">
              <div className="text-white text-base font-semibold truncate max-w-[120px]">{user.name || 'User'}</div>
              <div className="text-gray-400 text-xs">Welcome back!</div>
            </div>
          </div>

          <div className="flex flex-col gap-2 w-full flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-700 scrollbar-track-transparent pr-2">
            {navItems.map((item) => (
              <NavCard
                key={item.path}
                title={item.title}
                path={item.path}
                icon={item.icon}
              />
            ))}
          </div>
        </div>

        <div className="w-full pt-4 border-t border-gray-800">
          <button
            onClick={() => { setIsSignedOut(true) }}
            className="group flex items-center justify-start cursor-pointer gap-3 p-3 rounded-lg w-full transition-all duration-200 hover:bg-red-600"
            disabled={isSignedOut}
          >
            <FiLogOut className={`flex-shrink-0 text-lg transition-colors duration-200 ${isSignedOut
              ? 'text-gray-600'
              : 'text-red-500 group-hover:text-white'
              }`} />
            <span className={`text-sm font-medium transition-colors duration-200 ${isSignedOut
              ? 'text-gray-600'
              : 'text-white group-hover:text-white'
              }`}>
              {isSignedOut ? 'Signing Out...' : 'Sign Out'}
            </span>
          </button>
        </div>
      </div>
      <div className=" flex flex-col sm:items-center sm:justify-between p-4 pt-10 gap-20 h-full sm:hidden bg-white">
        <div className="flex flex-col sm:items-center sm:justify-center sm:gap-24 sm:w-full sm:pt-10 items-center justify-between">
          <div className="flex flex-row justify-between items-center w-full">
            <div className="flex flex-col items-center justify-center gap-2">
              <div className="relative">
                <div className="rounded-full bg-black w-12 h-12 flex items-center justify-center shadow-md">
                  <FiUser className="text-white text-lg" />
                </div>
                <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
              </div>
              <div className="text-center">
                <div className="text-black text-sm font-semibold truncate max-w-[100px]">{user.name || 'User'}</div>
              </div>
            </div>
            <div>
              <FaBars onClick={handleToggle} className="text-black text-4xl sm:hidden" />
            </div>
          </div>
          <div className={`w-full bg-white rounded-xl border-2 border-black shadow-lg sm:flex sm:flex-col sm:items-center sm:justify-center sm:gap-4 sm:w-full grid transition-all duration-300 ease-in-out ${isOpen ? 'grid-rows-[1fr] py-4 px-3' : 'grid-rows-[0fr] py-0 px-3'}`}>
            <div className="overflow-hidden w-full">
              <div className="space-y-2 max-h-[50vh] overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent">

                {isLoading && (
                  <div className="flex items-center justify-center p-4">
                    <div className="text-gray-500 text-sm">Loading conversations...</div>
                  </div>
                )}

                {error && (
                  <div className="flex items-center justify-center p-4">
                    <div className="text-black text-sm">Error: {error}</div>
                  </div>
                )}
                {navItems.map((item) => (
                  <NavCard
                    key={item.path}
                    title={item.title}
                    path={item.path}
                    icon={item.icon}
                  />
                ))}
              </div>

              <div className="mt-3 pt-3 border-t-2 border-black">
                <button
                  onClick={() => { setIsSignedOut(true) }}
                  className="group flex items-center justify-start cursor-pointer gap-3 p-3 rounded-lg w-full transition-all duration-200 hover:bg-red-50"
                  disabled={isSignedOut}
                >
                  <FiLogOut className={`flex-shrink-0 text-lg transition-colors duration-200 ${isSignedOut
                    ? 'text-gray-400'
                    : 'text-red-500 group-hover:text-red-600'
                    }`} />
                  <span className={`text-sm font-medium transition-colors duration-200 ${isSignedOut
                    ? 'text-gray-400'
                    : 'text-black group-hover:text-red-600'
                    }`}>
                    {isSignedOut ? 'Signing Out...' : 'Sign Out'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
