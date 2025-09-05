'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { Program, Plan, Log } from '@/types';
import axios from 'axios';
import { Search, ChevronLeft, ChevronRight, Trash2, X, Heart, Calendar, Clock, BookOpen } from 'lucide-react';
import { API_BASE_URL } from '@/config';

export default function DashboardPage() {
  const { user, token } = useAuth();
  const router = useRouter();
  const [programs, setPrograms] = useState<Program[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [logs, setLogs] = useState<Log[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [loading, setLoading] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [programToDelete, setProgramToDelete] = useState<Program | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [showDateModal, setShowDateModal] = useState(false);
  const [upcomingLogs, setUpcomingLogs] = useState<Log[]>([]);

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user]);

  // Refetch logs when month changes
  useEffect(() => {
    if (user && token) {
      fetchLogsForMonth();
    }
  }, [currentMonth, user, token]);

  const fetchData = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      // Fetch programs and plans
      const [programsRes, plansRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/api/programs?ownerId=me`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }),
        axios.get(`${API_BASE_URL}/api/plans`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        })
      ]);
      
      setPrograms(programsRes.data || []);
      setPlans(plansRes.data || []);
      
      // Fetch upcoming logs
      await fetchUpcomingLogs();
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false)
    }
  };

  const fetchLogsForMonth = async () => {
    if (!user || !token) return;
    
    try {
      const startOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
      const endOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);
      
      const logsRes = await axios.get(`${API_BASE_URL}/api/logs/calendar`, {
        headers: {
          'Authorization': `Bearer ${token}`
        },
        params: {
          from: startOfMonth.toISOString().split('T')[0],
          to: endOfMonth.toISOString().split('T')[0]
        }
      });
      setLogs(logsRes.data || []);
    } catch (error) {
      console.error('Failed to fetch logs:', error);
    }
  };

  const fetchUpcomingLogs = async () => {
    if (!user || !token) return;
    
    try {
      const today = new Date();
      const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
      
      const logsRes = await axios.get(`${API_BASE_URL}/api/logs/calendar`, {
        headers: {
          'Authorization': `Bearer ${token}`
        },
        params: {
          from: today.toISOString().split('T')[0],
          to: nextWeek.toISOString().split('T')[0]
        }
      });
      
      // Filter for upcoming incomplete logs
      const upcoming = logsRes.data.filter((log: Log) => 
        log.scheduledFor && 
        new Date(log.scheduledFor) >= today && 
        !log.completed
      ).slice(0, 5); // Show next 5 upcoming activities
      
      setUpcomingLogs(upcoming);
    } catch (error) {
      console.error('Failed to fetch upcoming logs:', error);
    }
  };

  const filteredPrograms = programs.filter(program =>
    // Only show programs owned by the current user (private programs are only visible to owner)
    program.ownerId === user?.id &&
    (program.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
     program.description?.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const getProgramTag = (program: Program) => {
    const type = program.type?.toLowerCase() || 'general';
    
    // Don't show tag if type is "general" (default)
    if (type === 'general') {
      return null;
    }
    
    const tagColors: { [key: string]: string } = {
      'sport': 'bg-green-500',
      'fitness': 'bg-green-500',
      'workout': 'bg-green-500',
      'nutrition': 'bg-orange-500',
      'diet': 'bg-orange-500',
      'meal': 'bg-orange-500',
      'learning': 'bg-blue-500',
      'study': 'bg-blue-500',
      'education': 'bg-blue-500',
      'personal': 'bg-purple-500',
      'lifestyle': 'bg-purple-500',
      'hobby': 'bg-pink-500',
      'music': 'bg-pink-500',
      'art': 'bg-pink-500',
      'business': 'bg-cyan-500',
      'work': 'bg-cyan-500',
    };
    
    return {
      label: program.type,
      color: tagColors[type] || 'bg-gray-500'
    };
  };

  const getMonthDates = () => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const startDate = new Date(firstDay);
    startDate.setDate(firstDay.getDate() - firstDay.getDay());
    
    const dates = [];
    for (let i = 0; i < 42; i++) {
      const date = new Date(startDate);
      date.setDate(startDate.getDate() + i);
      dates.push(date);
    }
    return dates;
  };

  const getLogsForDate = (date: Date) => {
    return logs.filter(log => {
      if (!log.scheduledFor) return false;
      const logDate = new Date(log.scheduledFor);
      return logDate.toDateString() === date.toDateString();
    });
  };


  const handleDeleteClick = (e: React.MouseEvent, program: Program) => {
    e.stopPropagation(); // Prevent navigation to program view
    setProgramToDelete(program);
    setShowDeleteModal(true);
  };

  const handleDeleteProgram = async () => {
    if (!programToDelete || !user) return;
    
    setDeleting(true);
    try {
      await axios.delete(`${API_BASE_URL}/api/programs/${programToDelete.id}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      // Remove from local state
      setPrograms(prev => prev.filter(p => p.id !== programToDelete.id));
      setShowDeleteModal(false);
      setProgramToDelete(null);
      
      // Show success message (you could add a toast notification here)
    } catch (error) {
      console.error('Failed to delete program:', error);
      // Show error message
    } finally {
      setDeleting(false);
    }
  };

  const handleDateClick = (date: Date) => {
    setSelectedDate(date);
    setShowDateModal(true);
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', { 
      weekday: 'short', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Please log in to view your dashboard</h2>
          <p className="text-gray-600">You need to be authenticated to access this page.</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)]">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Welcome back, {user.name}!</h1>
        <p className="text-gray-600">Manage your programs and track your progress</p>
      </div>

      {/* Quick Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        {/* Last Program Card */}
        <div className="bg-white rounded-lg p-6 shadow-sm border">
          <h3 className="text-lg font-semibold text-gray-900 mb-3">Last Program</h3>
          {programs.length > 0 ? (
            <div>
              <h4 className="font-medium text-gray-900 mb-1">
                {programs[0].title}
              </h4>
              <p className="text-xs text-gray-500">
                Updated {new Date(programs[0].updatedAt).toLocaleDateString()}
              </p>
              <button
                onClick={() => router.push(`/programs/${programs[0].id}`)}
                className="mt-3 text-sm text-blue-600 hover:text-blue-800"
              >
                View Program →
              </button>
            </div>
          ) : (
            <div className="text-center py-4">
              <p className="text-gray-500 mb-3">No programs yet</p>
              <button
                onClick={() => router.push('/programs/new')}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
              >
                Create Your First Program
              </button>
            </div>
          )}
        </div>

        {/* Upcoming Activities Card */}
        <div className="bg-white rounded-lg p-6 shadow-sm border">
          <h3 className="text-lg font-semibold text-gray-900 mb-3">Upcoming Activities</h3>
          {upcomingLogs.length > 0 ? (
            <div className="space-y-2">
              {upcomingLogs.slice(0, 3).map((log) => (
                <div key={log.id} className="flex items-center justify-between text-sm">
                  <div>
                    <p className="font-medium text-gray-900">{log.program.title}</p>
                    <p className="text-gray-600">{log.program.type}</p>
                  </div>
                  <span className="text-xs text-gray-500">
                    {new Date(log.scheduledFor!).toLocaleDateString()}
                  </span>
                </div>
              ))}
              {upcomingLogs.length > 3 && (
                <p className="text-xs text-gray-500 mt-2">
                  +{upcomingLogs.length - 3} more
                </p>
              )}
            </div>
          ) : (
            <div className="text-center py-4">
              <p className="text-gray-500">No upcoming activities</p>
              <p className="text-xs text-gray-400 mt-1">Schedule some programs to get started</p>
            </div>
          )}
        </div>

        {/* Quick Actions Card */}
        <div className="bg-white rounded-lg p-6 shadow-sm border">
          <h3 className="text-lg font-semibold text-gray-900 mb-3">Quick Actions</h3>
          <div className="space-y-2">
            <button
              onClick={() => router.push('/programs/new')}
              className="w-full text-left px-3 py-2 text-sm bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100"
            >
              Create New Program
            </button>
            <button
              onClick={() => router.push('/plans/new')}
              className="w-full text-left px-3 py-2 text-sm bg-gray-50 text-gray-700 rounded-lg hover:bg-gray-100"
            >
              Create New Plan
            </button>
            <button
              onClick={() => router.push('/search')}
              className="w-full text-left px-3 py-2 text-sm bg-green-50 text-green-700 rounded-lg hover:bg-green-100"
            >
              Discover Programs
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Left Column - Plans and Programs */}
        <div className="xl:col-span-2 space-y-6">
          {/* Plans Section */}
          {plans.length > 0 && (
            <div className="bg-white rounded-lg p-6 shadow-sm border">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">My Plans</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {plans.map((plan) => (
                  <div 
                    key={plan.id} 
                    onClick={() => router.push(`/plans/${plan.id}`)}
                    className="border rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="font-medium text-gray-900 line-clamp-1">{plan.title}</h3>
                      <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                        {plan.programs.length} programs
                      </span>
                    </div>
                    {plan.description && (
                      <p className="text-sm text-gray-600 line-clamp-2 mb-3">{plan.description}</p>
                    )}
                    <div className="text-xs text-gray-500">
                      Updated {new Date(plan.updatedAt).toLocaleDateString()}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Programs Section */}
          <div className="bg-white rounded-lg p-6 shadow-sm border">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
              <h2 className="text-xl font-semibold text-gray-900">My Programs</h2>
              
              {/* Search Bar */}
              <div className="relative flex-1 sm:max-w-xs">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Search your programs..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              
              {/* Action Buttons */}
              <div className="flex space-x-2">
                <button
                  onClick={() => router.push('/plans/new')}
                  className="px-3 py-2 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  Create Plan
                </button>
                <button
                  onClick={() => router.push('/programs/new')}
                  className="px-3 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Create Program
                </button>
              </div>
            </div>

            {/* Programs List */}
            <div className="space-y-4">
              {filteredPrograms.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-gray-500 mb-4">No programs found</p>
                  <p className="text-sm text-gray-400">Create your first program to get started</p>
                </div>
              ) : (
                filteredPrograms.map((program) => {
                  const programTag = getProgramTag(program);
                  return (
                    <div 
                      key={program.id} 
                      className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer relative group"
                      onClick={() => router.push(`/programs/${program.id}`)}
                    >
                      {/* Delete Button - Only visible on hover */}
                      <button
                        onClick={(e) => handleDeleteClick(e, program)}
                        className="absolute top-2 right-2 p-2 bg-red-100 text-red-600 rounded-full opacity-0 group-hover:opacity-100 hover:bg-red-200 transition-all duration-200"
                        title="Delete program"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="text-lg font-semibold text-gray-900 flex-1 mr-2">{program.title}</h3>
                        <div className="flex items-center space-x-2">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                            program.isPublic 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-gray-100 text-gray-800'
                          }`}>
                            {program.isPublic ? 'Public' : 'Private'}
                          </span>
                        </div>
                      </div>
                      <p className="text-gray-600 text-sm mb-3">
                        {program.description || 'No description available'}
                      </p>
                      <div className="flex items-center justify-between">
                        <div className="flex flex-wrap gap-2">
                          {/* Only show type tag if it's not "general" */}
                          {programTag && (
                            <span className={`px-3 py-1 rounded-full text-xs font-medium text-white ${programTag.color}`}>
                              {programTag.label}
                            </span>
                          )}
                        </div>
                        
                        {/* Likes display */}
                        <div className="flex items-center space-x-3 text-sm text-gray-500">
                          <span className="flex items-center">
                            <Heart className="w-4 h-4 mr-1 text-red-500" />
                            {program.likes || 0}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right Column - Calendar & Logs */}
        <div className="xl:col-span-1">
          {/* Calendar Widget */}
          <div className="bg-white rounded-lg p-4 sm:p-6 shadow-sm border mb-6">
            <div className="flex items-center justify-between mb-4">
              <button
                onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1))}
                className="p-1 hover:bg-gray-100 rounded"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <h3 className="text-lg font-semibold text-gray-900">
                {currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </h3>
              <button
                onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1))}
                className="p-1 hover:bg-gray-100 rounded"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            {/* Days of week */}
            <div className="grid grid-cols-7 gap-1 mb-2">
              {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, index) => (
                <div key={`day-${index}`} className="text-center text-sm font-medium text-gray-500 py-2">
                  {day}
                </div>
              ))}
            </div>

            {/* Calendar grid */}
            <div className="grid grid-cols-7 gap-1">
              {getMonthDates().map((date, index) => {
                const isCurrentMonth = date.getMonth() === currentMonth.getMonth();
                const isToday = date.toDateString() === new Date().toDateString();
                const isSelected = date.toDateString() === selectedDate.toDateString();
                const dayLogs = getLogsForDate(date);
                
                return (
                  <button
                    key={index}
                    onClick={() => handleDateClick(date)}
                    className={`p-2 text-sm rounded ${
                      !isCurrentMonth ? 'text-gray-300' : 'text-gray-700'
                    } ${
                      isToday ? 'bg-blue-100 text-blue-700' : ''
                    } ${
                      isSelected ? 'bg-blue-500 text-white' : ''
                    } hover:bg-gray-100`}
                  >
                    {date.getDate()}
                    {dayLogs.length > 0 && (
                      <div className="w-1 h-1 bg-blue-400 rounded-full mx-auto mt-1"></div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

        </div>
      </div>

      {/* Date Modal - Show Programs for Selected Date */}
      {showDateModal && selectedDate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-black bg-opacity-50" onClick={() => setShowDateModal(false)} />
          <div className="bg-white rounded-lg p-6 w-full max-w-lg mx-4 relative z-10 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                Programs for {formatDate(selectedDate)}
              </h3>
              <button
                onClick={() => setShowDateModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            {/* Logs for this date */}
            {(() => {
              const dateLogs = getLogsForDate(selectedDate);
              return (
                <div className="space-y-4">
                  {dateLogs.length === 0 ? (
                    <div className="text-center py-8">
                      <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                      <p className="text-gray-500 mb-2">No programs scheduled for this date</p>
                      <p className="text-sm text-gray-400">Schedule a program to see it here</p>
                    </div>
                  ) : (
                    dateLogs.map(log => (
                      <div key={log.id} className="border rounded-lg p-4 bg-gray-50">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h4 className="font-semibold text-gray-900 mb-1">{log.program.title}</h4>
                            {log.notes && (
                              <p className="text-gray-600 text-sm mb-2">{log.notes}</p>
                            )}
                            <div className="flex items-center space-x-4 text-sm text-gray-500">
                              <span className="flex items-center">
                                <BookOpen className="w-4 h-4 mr-1" />
                                {log.program.type}
                              </span>
                              {log.completed && (
                                <span className="flex items-center text-green-600">
                                  <span className="w-2 h-2 bg-green-500 rounded-full mr-1"></span>
                                  Completed
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            <button
                              onClick={() => router.push(`/programs/${log.program.id}`)}
                              className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-medium hover:bg-blue-200"
                            >
                              View Program
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                  
                  {/* Programs that could be scheduled for this date */}
                  <div className="pt-4 border-t">
                    <h4 className="text-sm font-medium text-gray-700 mb-3">Available Programs</h4>
                    {programs.length === 0 ? (
                      <p className="text-gray-500 text-sm">No programs available</p>
                    ) : (
                      <div className="space-y-2">
                        {programs.slice(0, 3).map(program => (
                          <div key={program.id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                            <div className="flex-1">
                              <p className="text-sm font-medium text-gray-900">{program.title}</p>
                              <p className="text-xs text-gray-500">{program.type}</p>
                            </div>
                            <button
                              onClick={() => router.push(`/programs/${program.id}`)}
                              className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs hover:bg-blue-200"
                            >
                              View
                            </button>
                          </div>
                        ))}
                        {programs.length > 3 && (
                          <p className="text-xs text-gray-500 text-center">
                            +{programs.length - 3} more programs available
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && programToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-black bg-opacity-50" onClick={() => setShowDeleteModal(false)} />
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4 relative z-10">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Delete Program</h3>
              <button
                onClick={() => setShowDeleteModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="mb-6">
              <p className="text-gray-600 mb-2">
                Are you sure you want to delete <strong>&quot;{programToDelete.title}&quot;</strong>?
              </p>
              <p className="text-sm text-gray-500">
                This action cannot be undone. All logs associated with this program will also be deleted.
              </p>
            </div>
            
            <div className="flex space-x-3">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                disabled={deleting}
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteProgram}
                disabled={deleting}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
              >
                {deleting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    <span>Delete Program</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
