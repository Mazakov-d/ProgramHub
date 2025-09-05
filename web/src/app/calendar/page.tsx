'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Calendar, ChevronLeft, ChevronRight, Plus, Clock, Calendar as CalendarIcon, X, BookOpen } from 'lucide-react';
import axios from 'axios';
import { API_BASE_URL } from '@/config';
import { Log } from '@/types';

export default function CalendarPage() {
  const { user, token } = useAuth();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [showDateModal, setShowDateModal] = useState(false);
  const [logs, setLogs] = useState<Log[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user && token) {
      fetchLogs();
    }
  }, [user, token]);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_BASE_URL}/api/logs/calendar`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      setLogs(response.data);
    } catch (error) {
      console.error('Failed to fetch logs:', error);
    } finally {
      setLoading(false);
    }
  };

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days = [];
    
    // Add empty cells for days before the first day of the month
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }
    
    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(new Date(year, month, day));
    }
    
    return days;
  };

  const getLogsForDate = (date: Date) => {
    const dateStr = date.toISOString().split('T')[0];
    return logs.filter(log => {
      if (!log.scheduledFor) return false;
      const logDate = new Date(log.scheduledFor).toISOString().split('T')[0];
      return logDate === dateStr;
    });
  };

  const getUpcomingLogs = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    return logs
      .filter(log => {
        if (!log.scheduledFor) return false;
        const logDate = new Date(log.scheduledFor);
        logDate.setHours(0, 0, 0, 0);
        return logDate >= today;
      })
      .sort((a, b) => {
        if (!a.scheduledFor || !b.scheduledFor) return 0;
        return new Date(a.scheduledFor).getTime() - new Date(b.scheduledFor).getTime();
      })
      .slice(0, 5);
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const navigateMonth = (direction: 'prev' | 'next') => {
    setCurrentMonth(prev => {
      const newMonth = new Date(prev);
      if (direction === 'prev') {
        newMonth.setMonth(prev.getMonth() - 1);
      } else {
        newMonth.setMonth(prev.getMonth() + 1);
      }
      return newMonth;
    });
  };

  const handleDateClick = (date: Date) => {
    setSelectedDate(date);
    setShowDateModal(true);
  };

  const upcomingLogs = getUpcomingLogs();

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading calendar...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Calendar</h1>
          <p className="text-gray-600">Schedule and manage your programs</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Calendar */}
          <div className="lg:col-span-3">
            <div className="bg-white rounded-lg shadow-sm border p-6">
              {/* Calendar Header */}
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-gray-900">
                  {currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                </h2>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => navigateMonth('prev')}
                    className="p-2 hover:bg-gray-100 rounded-lg"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => setCurrentMonth(new Date())}
                    className="px-3 py-1 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg"
                  >
                    Today
                  </button>
                  <button
                    onClick={() => navigateMonth('next')}
                    className="p-2 hover:bg-gray-100 rounded-lg"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Calendar Grid */}
              <div className="grid grid-cols-7 gap-1">
                {/* Day Headers */}
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                  <div key={day} className="p-2 text-center text-sm font-medium text-gray-500">
                    {day}
                  </div>
                ))}

                {/* Calendar Days */}
                {getDaysInMonth(currentMonth).map((day, index) => {
                  if (!day) {
                    return <div key={index} className="p-2"></div>;
                  }

                  const dayLogs = getLogsForDate(day);
                  const isToday = day.toDateString() === new Date().toDateString();
                  const isSelected = selectedDate && day.toDateString() === selectedDate.toDateString();

                  return (
                    <button
                      key={day.getTime()}
                      onClick={() => handleDateClick(day)}
                      className={`p-2 text-left hover:bg-gray-50 rounded-lg transition-colors ${
                        isToday ? 'bg-blue-50 text-blue-600' : ''
                      } ${isSelected ? 'ring-2 ring-blue-500' : ''}`}
                    >
                      <div className="text-sm font-medium">{day.getDate()}</div>
                      {dayLogs.length > 0 && (
                        <div className="mt-1 space-y-1">
                          {dayLogs.slice(0, 2).map(log => (
                            <div
                              key={log.id}
                              className={`text-xs px-1 py-0.5 rounded truncate ${
                                log.completed 
                                  ? 'bg-green-100 text-green-700' 
                                  : 'bg-blue-100 text-blue-700'
                              }`}
                              title={log.program.title}
                            >
                              {log.program.title}
                            </div>
                          ))}
                          {dayLogs.length > 2 && (
                            <div className="text-xs text-gray-500">
                              +{dayLogs.length - 2} more
                            </div>
                          )}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column - Upcoming Programs */}
          <div className="lg:col-span-1">
            {/* Upcoming Programs */}
            <div className="bg-white rounded-lg shadow-sm border p-6 mb-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Upcoming Programs</h3>
              {upcomingLogs.length === 0 ? (
                <p className="text-gray-500 text-center py-4">No upcoming programs</p>
              ) : (
                <div className="space-y-3">
                  {upcomingLogs.map(log => (
                    <div key={log.id} className="border border-gray-200 rounded-lg p-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h4 className="font-medium text-gray-900">{log.program.title}</h4>
                          <div className="flex items-center space-x-2 text-sm text-gray-500 mt-1">
                            <CalendarIcon className="w-3 h-3" />
                            <span>{new Date(log.scheduledFor!).toLocaleDateString()}</span>
                          </div>
                          {log.notes && (
                            <p className="text-xs text-gray-600 mt-1 line-clamp-2">{log.notes}</p>
                          )}
                        </div>
                        {log.completed && (
                          <div className="flex items-center text-green-600 text-xs">
                            <span className="w-2 h-2 bg-green-500 rounded-full mr-1"></span>
                            Done
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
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
                <X className="w-6 h-6" />
              </button>
            </div>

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
                        </div>
                      </div>
                    ))
                  )}
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}