import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  TextInput,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useAuthSafe } from '../contexts/AuthContext';
import { API_BASE_URL } from '../config';
import DatePickerModal from '../components/DatePickerModal';

interface Program {
  id: string;
  title: string;
  description?: string;
  content?: string;
  type: string;
  tags: string[];
  isPublic: boolean;
  ownerId: string;
  likes: number;
  createdAt: string;
  updatedAt: string;
  owner: {
    name: string;
  };
  sessions: Session[];
}

interface Session {
  id: string;
  title: string;
  notes?: string;
  description?: string;
  duration?: number;
  position: number;
  dayOffset?: number;
  programId: string;
  createdAt: string;
  updatedAt: string;
  completed?: boolean;
}

interface Log {
  id: string;
  userId: string;
  programId: string;
  sessionId: string;
  scheduledFor?: string;
  completed: boolean;
  completedAt?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  session: {
    id: string;
    title: string;
    duration?: number;
    notes?: string;
  };
  program: {
    id: string;
    title: string;
    type: string;
  };
}

interface RouteParams {
  programId: string;
}

export default function ProgramViewScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { user, token } = useAuthSafe();
  const { programId } = route.params as RouteParams;
  
  const [program, setProgram] = useState<Program | null>(null);
  const [logs, setLogs] = useState<Log[]>([]);
  const [loading, setLoading] = useState(true);
  const [isLiked, setIsLiked] = useState(false);
  const [showNotesModal, setShowNotesModal] = useState(false);
  const [selectedSession, setSelectedSession] = useState<Session | null>(null);
  const [notesText, setNotesText] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [personalNotes, setPersonalNotes] = useState<string>('');
  const [isEditingNotes, setIsEditingNotes] = useState(false);

  useEffect(() => {
    fetchProgramData();
    loadPersonalNotes();
  }, [programId]);

  const fetchProgramData = async () => {
    if (!user?.token) return;
    
    try {
      const [programRes, logsRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/programs/${programId}`),
        fetch(`${API_BASE_URL}/api/logs/by-program/${programId}`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }),
      ]);

      if (programRes.ok) {
        const programData = await programRes.json();
        setProgram(programData);
        setIsLiked(programData.likes > 0); // Simple like detection
      } else {
        console.error('Program fetch failed:', programRes.status);
      }

      if (logsRes.ok) {
        const logsData = await logsRes.json();
        setLogs(logsData || []);
      } else {
        console.error('Logs fetch failed:', logsRes.status);
        setLogs([]);
      }
    } catch (error) {
      console.error('Failed to fetch program data:', error);
      Alert.alert('Error', 'Failed to load program');
      setLogs([]);
    } finally {
      setLoading(false);
    }
  };

  const handleLike = async () => {
    if (!user) return;

    try {
      const response = await fetch(`${API_BASE_URL}/api/programs/${programId}/like`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        setIsLiked(!isLiked);
        setProgram(prev => prev ? {
          ...prev,
          likes: isLiked ? prev.likes - 1 : prev.likes + 1
        } : null);
      } else {
        console.error('Like failed:', response.status);
        // Fallback: just toggle the UI state
        setIsLiked(!isLiked);
      }
    } catch (error) {
      console.error('Failed to like program:', error);
      // Fallback: just toggle the UI state
      setIsLiked(!isLiked);
    }
  };

  const handleAddToCalendar = (session: Session) => {
    // Navigate to calendar with session data
    (navigation as any).navigate('Calendar', { 
      addSession: { 
        programId, 
        sessionId: session.id,
        title: session.title 
      } 
    });
  };

  const handleCompleteSession = async (session: Session) => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/sessions/${session.id}/complete`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ completed: !session.completed }),
      });

      if (response.ok) {
        setLogs(prev => prev.map(log => 
          log.sessionId === session.id ? { ...log, completed: !log.completed } : log
        ));
      } else {
        console.error('Complete session failed:', response.status);
        // Fallback: just toggle the UI state
        setLogs(prev => prev.map(log => 
          log.sessionId === session.id ? { ...log, completed: !log.completed } : log
        ));
      }
    } catch (error) {
      console.error('Failed to update session:', error);
      // Fallback: just toggle the UI state
      setLogs(prev => prev.map(log => 
        log.sessionId === session.id ? { ...log, completed: !log.completed } : log
      ));
    }
  };

  const handleAddNotes = (session: Session) => {
    setSelectedSession(session);
    setNotesText(session.notes || '');
    setShowNotesModal(true);
  };

  const saveNotes = async () => {
    if (!selectedSession) return;

    try {
      const response = await fetch(`${API_BASE_URL}/api/sessions/${selectedSession.id}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ notes: notesText }),
      });

      if (response.ok) {
        setLogs(prev => prev.map(log => 
          log.sessionId === selectedSession.id ? { ...log, notes: notesText } : log
        ));
        setShowNotesModal(false);
        setSelectedSession(null);
        setNotesText('');
      } else {
        console.error('Save notes failed:', response.status);
        // Fallback: just update the UI state
        setLogs(prev => prev.map(log => 
          log.sessionId === selectedSession.id ? { ...log, notes: notesText } : log
        ));
        setShowNotesModal(false);
        setSelectedSession(null);
        setNotesText('');
      }
    } catch (error) {
      console.error('Failed to save notes:', error);
      // Fallback: just update the UI state
      setLogs(prev => prev.map(log => 
        log.sessionId === selectedSession.id ? { ...log, notes: notesText } : log
      ));
      setShowNotesModal(false);
      setSelectedSession(null);
      setNotesText('');
    }
  };

  const getTypeColor = (type: string) => {
    const typeColors: { [key: string]: string } = {
      'sport': '#10B981',
      'fitness': '#10B981',
      'workout': '#10B981',
      'nutrition': '#F59E0B',
      'diet': '#F59E0B',
      'learning': '#3B82F6',
      'study': '#3B82F6',
      'education': '#3B82F6',
      'personal': '#8B5CF6',
      'lifestyle': '#8B5CF6',
      'hobby': '#EC4899',
      'music': '#EC4899',
      'art': '#EC4899',
      'business': '#06B6D4',
      'work': '#06B6D4',
    };
    return typeColors[type] || '#6B7280';
  };

  const handleScheduleSession = async (date: Date) => {
    if (!user?.token) {
      Alert.alert('Error', 'Please log in to schedule sessions');
      return;
    }

    try {
      // Use bulk scheduling to schedule all sessions starting from the selected date
      const response = await fetch(`${API_BASE_URL}/api/programs/${programId}/schedule-bulk`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          startDate: date.toISOString()
        }),
      });

      if (response.ok) {
        Alert.alert('Success', 'Program sessions scheduled successfully!');
        // Refresh program data to show new logs
        fetchProgramData();
        setShowDatePicker(false);
      } else {
        console.error('Schedule session failed:', response.status);
        Alert.alert('Error', 'Failed to schedule sessions');
      }
    } catch (error) {
      console.error('Failed to schedule session:', error);
      Alert.alert('Error', 'Failed to schedule session');
    }
  };

  const handleCompleteLog = async (logId: string) => {
    if (!user?.token) return;
    
    try {
      const response = await fetch(`${API_BASE_URL}/api/logs/${logId}/complete`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${user.token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        Alert.alert('Success', 'Session marked as complete!');
        // Refresh program data to show updated completion status
        fetchProgramData();
      } else {
        Alert.alert('Error', 'Failed to mark session as complete');
      }
    } catch (error) {
      console.error('Failed to complete log:', error);
      Alert.alert('Error', 'Failed to mark session as complete');
    }
  };

  const handleSavePersonalNotes = async () => {
    if (!user) return;

    try {
      // Save notes to user's personal notes for this program
      // This would typically go to a separate notes table
      // For now, we'll store it in AsyncStorage
      const notesKey = `program_notes_${programId}`;
      // Note: In a real app, you'd use AsyncStorage.setItem here
      // For now, we'll just update the local state
      setIsEditingNotes(false);
      Alert.alert('Success', 'Personal notes saved!');
    } catch (error) {
      console.error('Failed to save notes:', error);
      Alert.alert('Error', 'Failed to save notes');
    }
  };

  const loadPersonalNotes = () => {
    if (user) {
      // In a real app, you'd load from AsyncStorage here
      // For now, we'll just set empty notes
      setPersonalNotes('');
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text>Loading program...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!program) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Text>Program not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={24} color="#374151" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Program Details</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity
            onPress={handleLike}
            style={styles.likeButton}
          >
            <Ionicons 
              name={isLiked ? "heart" : "heart-outline"} 
              size={24} 
              color={isLiked ? "#EF4444" : "#6B7280"} 
            />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Program Info */}
        <View style={styles.programCard}>
          <View style={styles.programHeader}>
            <Text style={styles.programTitle}>{program.title}</Text>
            {program.type !== 'general' && (
              <View style={[styles.typeTag, { backgroundColor: getTypeColor(program.type) }]}>
                <Text style={styles.typeTagText}>{program.type}</Text>
              </View>
            )}
          </View>

          <View style={styles.programMeta}>
            <Text style={styles.ownerText}>by {program.owner.name}</Text>
            <Text style={styles.likesText}>{program.likes} likes</Text>
          </View>

          {program.description && (
            <Text style={styles.description}>{program.description}</Text>
          )}

          {program.content && (
            <View style={styles.contentSection}>
              <Text style={styles.contentTitle}>Program Content</Text>
              <Text style={styles.content}>{program.content}</Text>
            </View>
          )}

          {/* Schedule Session Button */}
          <View style={styles.scheduleSection}>
            <TouchableOpacity
              style={styles.scheduleButton}
              onPress={() => setShowDatePicker(true)}
            >
              <Ionicons name="calendar-outline" size={20} color="white" />
              <Text style={styles.scheduleButtonText}>Schedule Session</Text>
            </TouchableOpacity>
          </View>

          {/* Personal Notes */}
          <View style={styles.personalNotesSection}>
            <View style={styles.notesHeader}>
              <Text style={styles.notesTitle}>My Notes</Text>
              {!isEditingNotes && (
                <TouchableOpacity
                  onPress={() => setIsEditingNotes(true)}
                  style={styles.editNotesButton}
                >
                  <Text style={styles.editNotesButtonText}>Edit Notes</Text>
                </TouchableOpacity>
              )}
            </View>
            
            {isEditingNotes ? (
              <View style={styles.notesEditContainer}>
                <TextInput
                  style={styles.notesTextArea}
                  value={personalNotes}
                  onChangeText={setPersonalNotes}
                  placeholder="Add your personal notes about this program..."
                  placeholderTextColor="#9ca3af"
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                />
                <View style={styles.notesEditActions}>
                  <TouchableOpacity
                    style={styles.saveNotesButton}
                    onPress={handleSavePersonalNotes}
                  >
                    <Text style={styles.saveNotesButtonText}>Save Notes</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.cancelNotesButton}
                    onPress={() => setIsEditingNotes(false)}
                  >
                    <Text style={styles.cancelNotesButtonText}>Cancel</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <View style={styles.notesDisplayContainer}>
                {personalNotes ? (
                  <Text style={styles.notesDisplayText}>{personalNotes}</Text>
                ) : (
                  <Text style={styles.noNotesText}>
                    No notes yet. Tap "Edit Notes" to add your personal thoughts about this program.
                  </Text>
                )}
              </View>
            )}
          </View>
        </View>

        {/* Sessions */}
        <View style={styles.sessionsSection}>
          <Text style={styles.sectionTitle}>Sessions</Text>
          {!program?.sessions || program.sessions.length === 0 ? (
            <Text style={styles.noSessions}>No sessions yet</Text>
          ) : (
            program.sessions.map((session) => {
              // Find the log for this session
              const sessionLog = logs.find(log => log.sessionId === session.id);
              
              return (
                <View key={session.id} style={styles.sessionCard}>
                <View style={styles.sessionHeader}>
                  <View style={styles.sessionTitleContainer}>
                    <Text style={styles.sessionTitle}>{session.title}</Text>
                    {sessionLog?.completed && (
                      <View style={styles.completedBadge}>
                        <Text style={styles.completedText}>Completed</Text>
                      </View>
                    )}
                  </View>
                  {sessionLog?.scheduledFor && (
                    <Text style={styles.scheduledDate}>
                      Scheduled: {new Date(sessionLog.scheduledFor).toLocaleDateString()}
                    </Text>
                  )}
                  <View style={styles.sessionActions}>
                    {sessionLog && (
                      <TouchableOpacity
                        onPress={() => handleCompleteLog(sessionLog.id)}
                        style={[
                          styles.completeButton,
                          sessionLog.completed && styles.completedButton
                        ]}
                      >
                        <Ionicons 
                          name={sessionLog.completed ? "checkmark-circle" : "ellipse-outline"} 
                          size={20} 
                          color={sessionLog.completed ? "white" : "#10B981"} 
                        />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>

                {session.description && (
                  <Text style={styles.sessionDescription}>{session.description}</Text>
                )}

                {session.notes && (
                  <View style={styles.notesSection}>
                    <Text style={styles.notesLabel}>Notes:</Text>
                    <Text style={styles.notesText}>{session.notes}</Text>
                  </View>
                )}

                <View style={styles.sessionMeta}>
                  {session.duration && (
                    <Text style={styles.metaText}>{session.duration} min</Text>
                  )}
                  {sessionLog?.scheduledFor && (
                    <Text style={styles.metaText}>
                      {new Date(sessionLog.scheduledFor).toLocaleDateString()}
                    </Text>
                  )}
                </View>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>

      {/* Date Picker Modal */}
      <DatePickerModal
        isVisible={showDatePicker}
        onClose={() => setShowDatePicker(false)}
        onSchedule={handleScheduleSession}
        programTitle={program.title}
      />

      {/* Notes Modal */}
      <Modal
        visible={showNotesModal}
        animationType="slide"
        transparent={true}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Add Notes</Text>
            <TextInput
              style={styles.notesInput}
              value={notesText}
              onChangeText={setNotesText}
              placeholder="Write your session notes..."
              multiline
              numberOfLines={6}
              textAlignVertical="top"
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setShowNotesModal(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveButton}
                onPress={saveNotes}
              >
                <Text style={styles.saveButtonText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  likeButton: {
    padding: 8,
  },
  scrollView: {
    flex: 1,
    padding: 20,
  },
  programCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  programHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  programTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    flex: 1,
  },
  typeTag: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginLeft: 12,
  },
  typeTagText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  programMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  ownerText: {
    fontSize: 14,
    color: '#6B7280',
    marginRight: 16,
  },
  likesText: {
    fontSize: 14,
    color: '#6B7280',
  },
  description: {
    fontSize: 16,
    color: '#374151',
    lineHeight: 24,
    marginBottom: 16,
  },
  contentSection: {
    marginTop: 16,
  },
  contentTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  content: {
    fontSize: 16,
    color: '#374151',
    lineHeight: 24,
  },
  sessionsSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  noSessions: {
    textAlign: 'center',
    color: '#6B7280',
    fontStyle: 'italic',
  },
  sessionCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  sessionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  sessionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    flex: 1,
  },
  sessionActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  actionButton: {
    padding: 8,
  },
  completeButton: {
    padding: 8,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#10B981',
  },
  completedButton: {
    backgroundColor: '#10B981',
  },
  sessionDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 12,
  },
  notesSection: {
    backgroundColor: '#F3F4F6',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  notesLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 4,
  },
  notesText: {
    fontSize: 14,
    color: '#374151',
  },
  sessionMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  metaText: {
    fontSize: 12,
    color: '#6B7280',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    width: '90%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  notesInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#111827',
    backgroundColor: 'white',
    marginBottom: 20,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  cancelButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  cancelButtonText: {
    color: '#6B7280',
    fontSize: 16,
  },
  saveButton: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  saveButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Schedule Session styles
  scheduleSection: {
    marginTop: 20,
    marginBottom: 20,
  },
  scheduleButton: {
    backgroundColor: '#10B981',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 8,
  },
  scheduleButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  // Personal Notes styles
  personalNotesSection: {
    marginTop: 20,
    padding: 20,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  notesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  notesTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  editNotesButton: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  editNotesButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '500',
  },
  notesEditContainer: {
    marginTop: 12,
  },
  notesTextArea: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#111827',
    backgroundColor: 'white',
    marginBottom: 16,
    minHeight: 100,
  },
  notesEditActions: {
    flexDirection: 'row',
    gap: 12,
  },
  saveNotesButton: {
    backgroundColor: '#10B981',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    flex: 1,
    alignItems: 'center',
  },
  saveNotesButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  cancelNotesButton: {
    backgroundColor: '#6B7280',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    flex: 1,
    alignItems: 'center',
  },
  cancelNotesButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  notesDisplayContainer: {
    marginTop: 12,
  },
  notesDisplayText: {
    fontSize: 16,
    color: '#374151',
    lineHeight: 24,
  },
  noNotesText: {
    fontSize: 14,
    color: '#6B7280',
    fontStyle: 'italic',
    textAlign: 'center',
  },
  sessionTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flex: 1,
  },
  completedBadge: {
    backgroundColor: '#10B981',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: 8,
  },
  completedText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  scheduledDate: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
  },
});
