import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
  SafeAreaView,
} from 'react-native';
import { useAuthSafe } from '../contexts/AuthContext';
import { Session, Log } from '../types/index';
import axios from 'axios';
import { Ionicons } from '@expo/vector-icons';

export default function CalendarScreen() {
  const { user, token } = useAuthSafe();
  const [logs, setLogs] = useState<Log[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showDayModal, setShowDayModal] = useState(false);
  const [selectedDayLogs, setSelectedDayLogs] = useState<Log[]>([]);
  const [selectedDayDate, setSelectedDayDate] = useState<Date | null>(null);

  useEffect(() => {
    if (user && token) {
      fetchData();
    }
  }, [user, token]);

  const fetchData = async () => {
    if (!user || !token) return;
    
    setLoading(true);
    try {
      // Get current month date range for logs
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      
      const logsRes = await axios.get('http://192.168.1.157:3001/api/logs/calendar', {
        headers: {
          'Authorization': `Bearer ${token}`
        },
        params: {
          from: startOfMonth.toISOString(),
          to: endOfMonth.toISOString()
        }
      });

      setLogs(logsRes.data || []);
    } catch (error: any) {
      console.error('Failed to fetch data:', error);
      if (error.response?.status === 401) {
        // Token expired or invalid, logout user
        // Note: CalendarScreen doesn't have logout, so we'll just show an error
        Alert.alert('Error', 'Authentication failed. Please log in again.');
      } else {
        Alert.alert('Error', 'Failed to load your sessions');
      }
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  const toggleLogCompletion = async (logId: string) => {
    if (!user || !token) return;
    
    try {
      // Use the new API endpoint to mark log as complete
      await axios.patch(`http://192.168.1.157:3001/api/logs/${logId}/complete`, {}, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      // Refresh logs to show updated completion status
      await fetchData();
    } catch (error: any) {
      console.error('Failed to toggle log completion:', error);
      Alert.alert('Error', 'Failed to update session completion');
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

  const getLogsForDate = (date: Date) => {
    const dateStr = date.toISOString().split('T')[0];
    return logs.filter(log => {
      if (!log.scheduledFor) return false;
      return log.scheduledFor.split('T')[0] === dateStr;
    });
  };

  const isSessionCompleted = (sessionId: string) => {
    const log = logs.find(log => log.sessionId === sessionId);
    return log?.completed || false;
  };

  const showDayPrograms = (date: Date, dayLogs: Log[]) => {
    setSelectedDayDate(date);
    setSelectedDayLogs(dayLogs);
    setShowDayModal(true);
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
              
              {getLogsForDate(date).map((log) => (
                <TouchableOpacity
                  key={log.id}
                  style={[
                    styles.sessionCard,
                    log.completed && styles.completedSession,
                  ]}
                  onPress={() => toggleLogCompletion(log.id)}
                >
                  <View style={styles.sessionHeader}>
                    <Text
                      style={[
                        styles.sessionTitle,
                        log.completed && styles.completedSessionText,
                      ]}
                      numberOfLines={1}
                    >
                      {log.session.title}
                    </Text>
                    <Ionicons
                      name={log.completed ? 'checkmark-circle' : 'ellipse-outline'}
                      size={20}
                      color={log.completed ? '#10b981' : '#6b7280'}
                    />
                  </View>
                  
                  <Text
                    style={[
                      styles.sessionProgram,
                      log.completed && styles.completedSessionText,
                    ]}
                    numberOfLines={1}
                  >
                    {log.program.title}
                  </Text>
                  
                  {log.session.duration && (
                    <Text
                      style={[
                        styles.sessionDuration,
                        log.completed && styles.completedSessionText,
                      ]}
                    >
                      {log.session.duration} min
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
            const dayLogs = getLogsForDate(date);
            
            return (
              <TouchableOpacity
                key={index}
                style={[
                  styles.calendarDay,
                  !isCurrentMonth && styles.otherMonthDay,
                  isToday && styles.today,
                ]}
                onPress={() => showDayPrograms(date, dayLogs)}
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
                
                {dayLogs.length > 0 && (
                  <View style={styles.daySessions}>
                    {dayLogs.slice(0, 2).map((log) => (
                      <View
                        key={log.id}
                        style={[
                          styles.miniSession,
                          log.completed && styles.miniCompletedSession,
                        ]}
                      />
                    ))}
                    {dayLogs.length > 2 && (
                      <Text style={styles.moreSessions}>+{dayLogs.length - 2}</Text>
                    )}
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Calendar</Text>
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
        ) : (
          <>
            {renderMonthView()}
            
            {/* Quick Stats */}
            <View style={styles.statsContainer}>
              <View style={styles.statCard}>
                <Text style={styles.statNumber}>{logs.length}</Text>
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
                  {logs.filter(log => !log.completed).length}
                </Text>
                <Text style={styles.statLabel}>Remaining</Text>
              </View>
            </View>

            {/* Empty state message when no sessions */}
            {logs.length === 0 && (
              <View style={styles.emptyState}>
                <Ionicons name="calendar-outline" size={48} color="#9ca3af" />
                <Text style={styles.emptyStateText}>No sessions scheduled</Text>
                <Text style={styles.emptyStateSubtext}>
                  Create programs and schedule sessions to see them in your calendar
                </Text>
              </View>
            )}
          </>
        )}
      </ScrollView>

      {/* Day Programs Modal */}
      {showDayModal && (
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {selectedDayDate?.toLocaleDateString('en-US', { 
                  weekday: 'long', 
                  year: 'numeric', 
                  month: 'long', 
                  day: 'numeric' 
                })}
              </Text>
              <TouchableOpacity
                style={styles.modalCloseButton}
                onPress={() => setShowDayModal(false)}
              >
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              {selectedDayLogs.length === 0 ? (
                <View style={styles.emptyDayState}>
                  <Ionicons name="calendar-outline" size={48} color="#9ca3af" />
                  <Text style={styles.emptyDayText}>No sessions scheduled</Text>
                  <Text style={styles.emptyDaySubtext}>
                    This day has no scheduled programs
                  </Text>
                </View>
              ) : (
                selectedDayLogs.map((log) => (
                  <View key={log.id} style={styles.dayLogCard}>
                    <View style={styles.dayLogHeader}>
                      <Text style={styles.dayLogTitle}>{log.session.title}</Text>
                      <View style={[
                        styles.dayLogStatus,
                        log.completed ? styles.completedStatus : styles.pendingStatus
                      ]}>
                        <Ionicons 
                          name={log.completed ? "checkmark-circle" : "ellipse-outline"} 
                          size={16} 
                          color={log.completed ? "#10B981" : "#6B7280"} 
                        />
                        <Text style={[
                          styles.dayLogStatusText,
                          log.completed ? styles.completedStatusText : styles.pendingStatusText
                        ]}>
                          {log.completed ? 'Completed' : 'Pending'}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.dayLogProgram}>{log.program.title}</Text>
                    {log.session.duration && (
                      <Text style={styles.dayLogDuration}>{log.session.duration} minutes</Text>
                    )}
                    {log.notes && (
                      <Text style={styles.dayLogNotes}>{log.notes}</Text>
                    )}
                  </View>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      )}
    </SafeAreaView>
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
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 12,
    margin: 20,
    maxHeight: '80%',
    width: '90%',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    flex: 1,
  },
  modalCloseButton: {
    padding: 4,
  },
  modalBody: {
    maxHeight: 400,
  },
  emptyDayState: {
    alignItems: 'center',
    padding: 40,
  },
  emptyDayText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyDaySubtext: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  dayLogCard: {
    backgroundColor: '#f9fafb',
    borderRadius: 8,
    padding: 16,
    margin: 16,
    marginBottom: 8,
  },
  dayLogHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  dayLogTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    flex: 1,
  },
  dayLogStatus: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dayLogStatusText: {
    fontSize: 12,
    fontWeight: '500',
    marginLeft: 4,
  },
  completedStatus: {
    backgroundColor: '#d1fae5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  completedStatusText: {
    color: '#065f46',
  },
  pendingStatus: {
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  pendingStatusText: {
    color: '#6b7280',
  },
  dayLogProgram: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 4,
  },
  dayLogDuration: {
    fontSize: 12,
    color: '#9ca3af',
    marginBottom: 4,
  },
  dayLogNotes: {
    fontSize: 12,
    color: '#6b7280',
    fontStyle: 'italic',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
});
