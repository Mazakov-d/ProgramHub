import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { Session, Log } from '../types';
import axios from 'axios';
import { Ionicons } from '@expo/vector-icons';

type CalendarView = 'month' | 'week';

export default function CalendarScreen() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [logs, setLogs] = useState<Log[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [viewMode, setViewMode] = useState<CalendarView>('week');
  const [selectedDate, setSelectedDate] = useState(new Date());

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [sessionsRes, logsRes] = await Promise.all([
        axios.get('http://localhost:3001/api/sessions/my'),
        axios.get('http://localhost:3001/api/logs/my'),
      ]);

      setSessions(sessionsRes.data);
      setLogs(logsRes.data);
    } catch (error) {
      console.error('Failed to fetch data:', error);
      Alert.alert('Error', 'Failed to load your sessions');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  const toggleSessionCompletion = async (sessionId: string) => {
    try {
      const existingLog = logs.find(log => log.sessionId === sessionId);
      
      if (existingLog) {
        // Update existing log
        await axios.put(`http://localhost:3001/api/logs/${existingLog.id}`, {
          completed: !existingLog.completed,
        });
      } else {
        // Create new log
        await axios.post('http://localhost:3001/api/logs', {
          sessionId,
          completed: true,
        });
      }
      
      // Refresh data
      fetchData();
    } catch (error) {
      console.error('Failed to toggle session completion:', error);
      Alert.alert('Error', 'Failed to update session');
    }
  };

  const getWeekDates = () => {
    const dates = [];
    const startOfWeek = new Date(selectedDate);
    startOfWeek.setDate(selectedDate.getDate() - selectedDate.getDay());
    
    for (let i = 0; i < 7; i++) {
      const date = new Date(startOfWeek);
      date.setDate(startOfWeek.getDate() + i);
      dates.push(date);
    }
    
    return dates;
  };

  const getSessionsForDate = (date: Date) => {
    return sessions.filter(session => {
      // For now, we'll show all sessions since we don't have scheduling yet
      // In a real app, you'd filter by scheduled date
      return true;
    });
  };

  const isSessionCompleted = (sessionId: string) => {
    const log = logs.find(log => log.sessionId === sessionId);
    return log?.completed || false;
  };

  const renderWeekView = () => {
    const weekDates = getWeekDates();
    
    return (
      <View style={styles.weekContainer}>
        <View style={styles.weekHeader}>
          {weekDates.map((date, index) => (
            <View key={index} style={styles.dayHeader}>
              <Text style={styles.dayName}>
                {date.toLocaleDateString('en-US', { weekday: 'short' })}
              </Text>
              <Text style={styles.dayNumber}>
                {date.getDate()}
              </Text>
            </View>
          ))}
        </View>
        
        <ScrollView style={styles.weekContent}>
          {weekDates.map((date, index) => (
            <View key={index} style={styles.dayColumn}>
              <Text style={styles.dateLabel}>
                {date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
              </Text>
              
              {getSessionsForDate(date).map((session) => (
                <TouchableOpacity
                  key={session.id}
                  style={[
                    styles.sessionCard,
                    isSessionCompleted(session.id) && styles.completedSession,
                  ]}
                  onPress={() => toggleSessionCompletion(session.id)}
                >
                  <View style={styles.sessionHeader}>
                    <Text
                      style={[
                        styles.sessionTitle,
                        isSessionCompleted(session.id) && styles.completedSessionText,
                      ]}
                      numberOfLines={1}
                    >
                      {session.title}
                    </Text>
                    <Ionicons
                      name={isSessionCompleted(session.id) ? 'checkmark-circle' : 'ellipse-outline'}
                      size={20}
                      color={isSessionCompleted(session.id) ? '#10b981' : '#6b7280'}
                    />
                  </View>
                  
                  <Text
                    style={[
                      styles.sessionProgram,
                      isSessionCompleted(session.id) && styles.completedSessionText,
                    ]}
                    numberOfLines={1}
                  >
                    {session.program.title}
                  </Text>
                  
                  {session.duration && (
                    <Text
                      style={[
                        styles.sessionDuration,
                        isSessionCompleted(session.id) && styles.completedSessionText,
                      ]}
                    >
                      {session.duration} min
                    </Text>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          ))}
        </ScrollView>
      </View>
    );
  };

  const renderMonthView = () => {
    const currentMonth = selectedDate.getMonth();
    const currentYear = selectedDate.getFullYear();
    const firstDay = new Date(currentYear, currentMonth, 1);
    const lastDay = new Date(currentYear, currentMonth + 1, 0);
    const startDate = new Date(firstDay);
    startDate.setDate(firstDay.getDate() - firstDay.getDay());
    
    const calendarDays = [];
    for (let i = 0; i < 42; i++) {
      const date = new Date(startDate);
      date.setDate(startDate.getDate() + i);
      calendarDays.push(date);
    }

    return (
      <View style={styles.monthContainer}>
        <View style={styles.monthHeader}>
          <TouchableOpacity
            style={styles.monthNavButton}
            onPress={() => {
              const newDate = new Date(selectedDate);
              newDate.setMonth(newDate.getMonth() - 1);
              setSelectedDate(newDate);
            }}
          >
            <Ionicons name="chevron-back" size={20} color="#2563eb" />
          </TouchableOpacity>
          
          <Text style={styles.monthTitle}>
            {selectedDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </Text>
          
          <TouchableOpacity
            style={styles.monthNavButton}
            onPress={() => {
              const newDate = new Date(selectedDate);
              newDate.setMonth(newDate.getMonth() + 1);
              setSelectedDate(newDate);
            }}
          >
            <Ionicons name="chevron-forward" size={20} color="#2563eb" />
          </TouchableOpacity>
        </View>

        <View style={styles.calendarGrid}>
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
            <Text key={day} style={styles.calendarDayHeader}>
              {day}
            </Text>
          ))}
          
          {calendarDays.map((date, index) => {
            const isCurrentMonth = date.getMonth() === currentMonth;
            const isToday = date.toDateString() === new Date().toDateString();
            const daySessions = getSessionsForDate(date);
            
            return (
              <View
                key={index}
                style={[
                  styles.calendarDay,
                  !isCurrentMonth && styles.otherMonthDay,
                  isToday && styles.today,
                ]}
              >
                <Text
                  style={[
                    styles.calendarDayNumber,
                    !isCurrentMonth && styles.otherMonthDayText,
                    isToday && styles.todayText,
                  ]}
                >
                  {date.getDate()}
                </Text>
                
                {daySessions.length > 0 && (
                  <View style={styles.daySessions}>
                    {daySessions.slice(0, 2).map((session) => (
                      <View
                        key={session.id}
                        style={[
                          styles.miniSession,
                          isSessionCompleted(session.id) && styles.miniCompletedSession,
                        ]}
                      />
                    ))}
                    {daySessions.length > 2 && (
                      <Text style={styles.moreSessions}>+{daySessions.length - 2}</Text>
                    )}
                  </View>
                )}
              </View>
            );
          })}
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Calendar</Text>
        <View style={styles.viewToggle}>
          <TouchableOpacity
            style={[styles.toggleButton, viewMode === 'week' && styles.activeToggleButton]}
            onPress={() => setViewMode('week')}
          >
            <Text
              style={[styles.toggleButtonText, viewMode === 'week' && styles.activeToggleButtonText]}
            >
              Week
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.toggleButton, viewMode === 'month' && styles.activeToggleButton]}
            onPress={() => setViewMode('month')}
          >
            <Text
              style={[styles.toggleButtonText, viewMode === 'month' && styles.activeToggleButtonText]}
            >
              Month
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Calendar Content */}
      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {loading ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Loading calendar...</Text>
          </View>
        ) : sessions.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="calendar-outline" size={48} color="#9ca3af" />
            <Text style={styles.emptyStateText}>No sessions scheduled</Text>
            <Text style={styles.emptyStateSubtext}>
              Create programs and sessions to see them in your calendar
            </Text>
          </View>
        ) : (
          <>
            {viewMode === 'week' ? renderWeekView() : renderMonthView()}
            
            {/* Quick Stats */}
            <View style={styles.statsContainer}>
              <View style={styles.statCard}>
                <Text style={styles.statNumber}>{sessions.length}</Text>
                <Text style={styles.statLabel}>Total Sessions</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statNumber}>
                  {logs.filter(log => log.completed).length}
                </Text>
                <Text style={styles.statLabel}>Completed</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statNumber}>
                  {sessions.length - logs.filter(log => log.completed).length}
                </Text>
                <Text style={styles.statLabel}>Remaining</Text>
              </View>
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    backgroundColor: 'white',
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
  },
  viewToggle: {
    flexDirection: 'row',
    backgroundColor: '#f3f4f6',
    borderRadius: 8,
    padding: 2,
  },
  toggleButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  activeToggleButton: {
    backgroundColor: 'white',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  toggleButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6b7280',
  },
  activeToggleButtonText: {
    color: '#2563eb',
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    fontSize: 16,
    color: '#6b7280',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyStateText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  
  // Week View Styles
  weekContainer: {
    backgroundColor: 'white',
    margin: 16,
    borderRadius: 12,
    overflow: 'hidden',
  },
  weekHeader: {
    flexDirection: 'row',
    backgroundColor: '#f8fafc',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  dayHeader: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
  },
  dayName: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
    textTransform: 'uppercase',
  },
  dayNumber: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginTop: 2,
  },
  weekContent: {
    maxHeight: 400,
  },
  dayColumn: {
    padding: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  dateLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748b',
    marginBottom: 8,
  },
  sessionCard: {
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#2563eb',
  },
  completedSession: {
    backgroundColor: '#f0fdf4',
    borderLeftColor: '#10b981',
  },
  sessionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  sessionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
    flex: 1,
    marginRight: 8,
  },
  completedSessionText: {
    color: '#10b981',
  },
  sessionProgram: {
    fontSize: 12,
    color: '#64748b',
    marginBottom: 4,
  },
  sessionDuration: {
    fontSize: 11,
    color: '#94a3b8',
  },
  
  // Month View Styles
  monthContainer: {
    backgroundColor: 'white',
    margin: 16,
    borderRadius: 12,
    overflow: 'hidden',
  },
  monthHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#f8fafc',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  monthNavButton: {
    padding: 8,
  },
  monthTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
  },
  calendarGrid: {
    padding: 16,
  },
  calendarDayHeader: {
    width: '14.28%',
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 8,
  },
  calendarDay: {
    width: '14.28%',
    aspectRatio: 1,
    padding: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  otherMonthDay: {
    backgroundColor: '#f8fafc',
  },
  today: {
    backgroundColor: '#dbeafe',
    borderColor: '#2563eb',
  },
  calendarDayNumber: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1e293b',
  },
  otherMonthDayText: {
    color: '#cbd5e1',
  },
  todayText: {
    color: '#2563eb',
    fontWeight: '600',
  },
  daySessions: {
    marginTop: 2,
    alignItems: 'center',
  },
  miniSession: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#2563eb',
    marginBottom: 1,
  },
  miniCompletedSession: {
    backgroundColor: '#10b981',
  },
  moreSessions: {
    fontSize: 8,
    color: '#64748b',
  },
  
  // Stats Styles
  statsContainer: {
    flexDirection: 'row',
    margin: 16,
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: '700',
    color: '#2563eb',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6b7280',
    textTransform: 'uppercase',
  },
});
