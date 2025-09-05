'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '../contexts/AuthContext';
import { User, LogOut, Plus, Search, Calendar, FolderOpen, Menu, X } from 'lucide-react';

export default function Navbar() {
  const { user, logout } = useAuth();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
  };

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  const closeSidebar = () => {
    setIsSidebarOpen(false);
  };

  return (
    <>
      {/* Main Navbar - Always visible */}
      <nav className="bg-white shadow-sm border-b fixed top-0 left-0 right-0 z-50">
        <div className="container mx-auto px-4">
          <div className="flex justify-between items-center h-16">
            {/* Logo - Always visible */}
            <Link href={user ? "/dashboard" : "/"} className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-lg">P</span>
              </div>
              <span className="text-xl font-bold text-gray-900">ProgramHub</span>
            </Link>

            {/* Desktop Navigation - Hidden on mobile */}
            <div className="hidden lg:flex items-center space-x-8">
              <Link 
                href="/search" 
                className="text-gray-600 hover:text-gray-900 flex items-center space-x-1"
              >
                <Search className="w-4 h-4" />
                <span>Search</span>
              </Link>
              {user && (
                <>
                  <Link 
                    href="/calendar" 
                    className="text-gray-600 hover:text-gray-900 flex items-center space-x-1"
                  >
                    <Calendar className="w-4 h-4" />
                    <span>Calendar</span>
                  </Link>
                  <Link 
                    href="/myprograms" 
                    className="text-gray-600 hover:text-gray-900 flex items-center space-x-1"
                  >
                    <FolderOpen className="w-4 h-4" />
                    <span>My Programs</span>
                  </Link>
                </>
              )}
            </div>

            {/* Right Section - Always visible */}
            <div className="flex items-center space-x-4">
              {/* Mobile Menu Button */}
              <button
                onClick={toggleSidebar}
                className="lg:hidden p-2 rounded-md text-gray-600 hover:text-gray-900 hover:bg-gray-100"
              >
                <Menu className="w-6 h-6" />
              </button>

              {/* Desktop Auth Section */}
              <div className="hidden lg:flex items-center space-x-4">
                {user ? (
                  <>
                    <Link 
                      href="/programs/new" 
                      className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center space-x-2"
                    >
                      <Plus className="w-4 h-4" />
                      <span>New Program</span>
                    </Link>
                    
                    <div className="flex items-center space-x-2">
                      <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center">
                        <User className="w-4 h-4 text-gray-600" />
                      </div>
                      <Link
                        href="/profile"
                        className="text-gray-700 hover:text-blue-600 transition-colors font-medium"
                      >
                        {user.name}
                      </Link>
                    </div>
                    
                    <button
                      onClick={handleLogout}
                      className="text-gray-600 hover:text-gray-900 flex items-center space-x-1"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Logout</span>
                    </button>
                  </>
                ) : (
                  <div className="flex items-center space-x-4">
                    <Link 
                      href="/login" 
                      className="text-gray-600 hover:text-gray-900"
                    >
                      Login
                    </Link>
                    <Link 
                      href="/signup" 
                      className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
                    >
                      Sign Up
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile Sidebar */}
      <div className={`fixed inset-0 z-40 lg:hidden ${isSidebarOpen ? 'block' : 'hidden'}`}>
        {/* Backdrop - Only cover the left side */}
        <div 
          className={`fixed left-0 top-16 -mt-px h-[calc(100vh-4rem+1px)] w-64 bg-black bg-opacity-20 transition-all duration-300 ${
            isSidebarOpen ? 'opacity-100' : 'opacity-0'
          }`}
          onClick={closeSidebar}
        />
        
        {/* Sidebar */}
        <div className={`fixed left-0 top-16 -mt-px h-[calc(100vh-4rem+1px)] w-64 bg-white shadow-xl transform transition-transform duration-300 ease-in-out ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}>
          <div className="flex flex-col h-full">
            {/* Sidebar Header */}
            <div className="flex items-center justify-between p-4 border-b">
              <span className="text-lg font-semibold text-gray-900">Menu</span>
              <button
                onClick={closeSidebar}
                className="p-2 rounded-md text-gray-600 hover:text-gray-900 hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Sidebar Navigation */}
            <div className="flex-1 p-4 space-y-4">
              <Link 
                href="/search" 
                className="flex items-center space-x-3 p-3 rounded-lg text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                onClick={closeSidebar}
              >
                <Search className="w-5 h-5" />
                <span>Search</span>
              </Link>
              
              {user && (
                <>
                  <Link 
                    href="/calendar" 
                    className="flex items-center space-x-3 p-3 rounded-lg text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                    onClick={closeSidebar}
                  >
                    <Calendar className="w-5 h-5" />
                    <span>Calendar</span>
                  </Link>
                  
                  <Link 
                    href="/myprograms" 
                    className="flex items-center space-x-3 p-3 rounded-lg text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                    onClick={closeSidebar}
                  >
                    <FolderOpen className="w-5 h-5" />
                    <span>My Programs</span>
                  </Link>
                  
                  <Link 
                    href="/profile" 
                    className="flex items-center space-x-3 p-3 rounded-lg text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                    onClick={closeSidebar}
                  >
                    <User className="w-5 h-5" />
                    <span>Profile</span>
                  </Link>
                  
                  <Link 
                    href="/programs/new" 
                    className="flex items-center space-x-3 p-3 rounded-lg text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                    onClick={closeSidebar}
                  >
                    <Plus className="w-5 h-5" />
                    <span>New Program</span>
                  </Link>
                </>
              )}
            </div>

            {/* Sidebar Footer - User Info & Logout */}
            {user && (
              <div className="p-4 border-t space-y-3">
                <div className="flex items-center space-x-3 p-3 rounded-lg bg-gray-50">
                  <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center">
                    <User className="w-5 h-5 text-gray-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">{user.name}</p>
                    <p className="text-xs text-gray-500">{user.email}</p>
                  </div>
                </div>
                
                <button
                  onClick={() => {
                    handleLogout();
                    closeSidebar();
                  }}
                  className="w-full flex items-center justify-center space-x-2 p-3 rounded-lg text-red-600 hover:text-red-700 hover:bg-red-50"
                >
                  <LogOut className="w-5 h-5" />
                  <span>Logout</span>
                </button>
              </div>
            )}

            {/* Sidebar Footer - Auth Links for non-logged users */}
            {!user && (
              <div className="p-4 border-t space-y-3">
                <Link 
                  href="/login" 
                  className="block w-full text-center p-3 rounded-lg text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                  onClick={closeSidebar}
                >
                  Login
                </Link>
                <Link 
                  href="/signup" 
                  className="block w-full text-center p-3 rounded-lg bg-blue-600 text-white hover:bg-blue-700"
                  onClick={closeSidebar}
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Spacer to prevent content from being hidden behind fixed navbar */}
      <div className="h-16"></div>
    </>
  );
}
