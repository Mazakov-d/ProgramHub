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
}


interface Log {
  id: string;
  userId: string;
  programId: string;
  scheduledFor?: string;
  completed: boolean;
  completedAt?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    name: string;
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

export default function ProgramDetailScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { user, token } = useAuthSafe();
  const { programId } = route.params as RouteParams;

  const [program, setProgram] = useState<Program | null>(null);
  const [logs, setLogs] = useState<Log[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [personalNotes, setPersonalNotes] = useState('');
  const [isLiked, setIsLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);

  useEffect(() => {
    if (user && token) {
      fetchProgram();
      fetchLogs();
    }
  }, [user, token, programId]);

  const fetchProgram = async () => {
    if (!user || !token) return;
    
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
        setLikeCount(programData.likes || 0);
        
        // Check if current user has liked this program
        if (user) {
          const hasLiked = programData.userLikes?.some((like: any) => like.userId === user.id) || false;
          setIsLiked(hasLiked);
        }
      } else {
        Alert.alert('Error', 'Failed to load program');
      }

      if (logsRes.ok) {
        const logsData = await logsRes.json();
        setLogs(logsData);
      }
    } catch (error) {
      console.error('Failed to fetch program:', error);
      Alert.alert('Error', 'Failed to load program');
    } finally {
      setLoading(false);
    }
  };

  const fetchLogs = async () => {
    if (!user || !token) return;
    
    try {
      const response = await fetch(`${API_BASE_URL}/api/logs/by-program/${programId}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const logsData = await response.json();
        setLogs(logsData);
      }
    } catch (error) {
      console.error('Failed to fetch logs:', error);
    }
  };

  const handleScheduleSession = async (date: Date, title?: string) => {
    if (!user || !token || !program) {
      console.error('Missing required data for scheduling:', { user: !!user, token: !!token, program: !!program });
      return;
    }

    try {
      console.log('Scheduling session for date:', date);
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
        console.log('Schedule response:', response);
        await fetchLogs();
        setShowDatePicker(false);
        Alert.alert('Success', 'Sessions scheduled successfully!');
      } else {
        throw new Error('Failed to schedule sessions');
      }
    } catch (error) {
      console.error('Failed to schedule session:', error);
      Alert.alert('Error', 'Failed to schedule sessions. Please try again.');
    }
  };

  const handleCompleteLog = async (logId: string) => {
    if (!user || !token) return;

    try {
      const response = await fetch(`${API_BASE_URL}/api/logs/${logId}/complete`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        await fetchLogs();
        Alert.alert('Success', 'Session marked as complete!');
      } else {
        throw new Error('Failed to complete session');
      }
    } catch (error) {
      console.error('Failed to complete session:', error);
      Alert.alert('Error', 'Failed to complete session');
    }
  };

  const handleLike = async () => {
    if (!user || !token) return;

    try {
      const response = await fetch(`${API_BASE_URL}/api/programs/${programId}/like`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        setIsLiked(data.isLiked);
        setLikeCount(data.likes);
      }
    } catch (error) {
      console.error('Failed to like program:', error);
      Alert.alert('Error', 'Failed to like program');
    }
  };

  const handleSaveNotes = async (logId: string, notes: string) => {
    if (!user || !token) return;

    try {
      const response = await fetch(`${API_BASE_URL}/api/logs/${logId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ notes }),
      });

      if (response.ok) {
        await fetchLogs();
        Alert.alert('Success', 'Notes saved successfully!');
      }
    } catch (error) {
      console.error('Failed to save notes:', error);
      Alert.alert('Error', 'Failed to save notes');
    }
  };


  const getTagInfo = (type: string) => {
    const tagColors: { [key: string]: { bg: string; text: string } } = {
      fitness: { bg: '#dbeafe', text: '#1e40af' },
      education: { bg: '#dcfce7', text: '#166534' },
      work: { bg: '#fef3c7', text: '#92400e' },
      health: { bg: '#fce7f3', text: '#be185d' },
      general: { bg: '#f3f4f6', text: '#374151' },
    };
    return tagColors[type] || tagColors.general;
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading program...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!program) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Program not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color="#374151" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Program Details</Text>
          <View style={styles.placeholder} />
        </View>

        {/* Program Info */}
        <View style={styles.programInfo}>
          <View style={styles.titleRow}>
            <Text style={styles.programTitle}>{program.title}</Text>
            <TouchableOpacity
              style={styles.likeButton}
              onPress={handleLike}
            >
              <Ionicons
                name={isLiked ? "heart" : "heart-outline"}
                size={24}
                color={isLiked ? "#ef4444" : "#6b7280"}
              />
              <Text style={styles.likeCount}>{likeCount}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.metaRow}>
            <Text style={styles.ownerText}>by {program.owner.name}</Text>
            <View style={styles.typeContainer}>
              <Text style={[styles.typeText, { color: getTagInfo(program.type).text }]}>
                {program.type}
              </Text>
            </View>
          </View>

          {program.tags.length > 0 && (
            <View style={styles.tagsContainer}>
              {program.tags.map((tag, index) => (
                <View key={index} style={styles.tag}>
                  <Text style={styles.tagText}>{tag}</Text>
                </View>
              ))}
            </View>
          )}

          {program.description && (
            <Text style={styles.description}>{program.description}</Text>
          )}

          {program.content && (
            <View style={styles.contentContainer}>
              <Text style={styles.contentTitle}>Program Content</Text>
              <Text style={styles.content}>{program.content}</Text>
            </View>
          )}
        </View>

        {/* Actions */}
        <View style={styles.actionsContainer}>
          <TouchableOpacity
            style={styles.scheduleButton}
            onPress={() => setShowDatePicker(true)}
          >
            <Ionicons name="calendar-outline" size={20} color="white" />
            <Text style={styles.scheduleButtonText}>Schedule Program</Text>
          </TouchableOpacity>
        </View>

        {/* User's Logs */}
        <View style={styles.logsContainer}>
          <Text style={styles.logsTitle}>Your Activities</Text>
          {logs.length === 0 ? (
            <View style={styles.emptyLogs}>
              <Text style={styles.emptyLogsText}>No activities yet</Text>
              <Text style={styles.emptyLogsSubtext}>Schedule this program to start tracking your progress</Text>
            </View>
          ) : (
            logs.map((log) => (
              <View key={log.id} style={styles.logCard}>
                <View style={styles.logHeader}>
                  <Text style={styles.logDate}>
                    {log.scheduledFor ? new Date(log.scheduledFor).toLocaleDateString() : 'No date set'}
                  </Text>
                  <View style={[
                    styles.statusBadge,
                    log.completed ? styles.completedBadge : styles.scheduledBadge
                  ]}>
                    <Text style={[
                      styles.statusText,
                      log.completed ? styles.completedText : styles.scheduledText
                    ]}>
                      {log.completed ? 'Completed' : 'Scheduled'}
                    </Text>
                  </View>
                </View>

                {log.completedAt && (
                  <Text style={styles.completedDate}>
                    Completed: {new Date(log.completedAt).toLocaleDateString()}
                  </Text>
                )}

                <View style={styles.logActions}>
                  {!log.completed && (
                    <TouchableOpacity
                      style={styles.completeButton}
                      onPress={() => handleCompleteLog(log.id)}
                    >
                      <Ionicons name="checkmark-circle-outline" size={20} color="#10b981" />
                      <Text style={styles.completeButtonText}>Mark Complete</Text>
                    </TouchableOpacity>
                  )}

                  <TouchableOpacity
                    style={styles.notesButton}
                    onPress={() => {
                      Alert.prompt(
                        'Personal Notes',
                        'Add your personal notes:',
                        [
                          { text: 'Cancel', style: 'cancel' },
                          {
                            text: 'Save',
                            onPress: (notes) => {
                              if (notes) {
                                handleSaveNotes(log.id, notes);
                              }
                            }
                          }
                        ],
                        'plain-text',
                        log.notes || ''
                      );
                    }}
                  >
                    <Ionicons name="create-outline" size={20} color="#6b7280" />
                    <Text style={styles.notesButtonText}>
                      {log.notes ? 'Edit Notes' : 'Add Notes'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {log.notes && (
                  <View style={styles.notesContainer}>
                    <Text style={styles.notesLabel}>Your Notes:</Text>
                    <Text style={styles.notesText}>{log.notes}</Text>
                  </View>
                )}
              </View>
            ))
          )}
        </View>
      </ScrollView>

      {/* Date Picker Modal */}
      <DatePickerModal
        isVisible={showDatePicker}
        onClose={() => setShowDatePicker(false)}
        onSchedule={handleScheduleSession}
        programTitle={program?.title || 'Program'}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#6b7280',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 16,
    color: '#ef4444',
  },
  scrollView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  placeholder: {
    width: 40,
  },
  programInfo: {
    backgroundColor: 'white',
    padding: 16,
    marginBottom: 8,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  programTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
    flex: 1,
    marginRight: 12,
  },
  likeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
  },
  likeCount: {
    marginLeft: 4,
    fontSize: 16,
    color: '#6b7280',
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  ownerText: {
    fontSize: 14,
    color: '#6b7280',
  },
  typeContainer: {
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  typeText: {
    fontSize: 12,
    fontWeight: '500',
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 12,
  },
  tag: {
    backgroundColor: '#e5e7eb',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 6,
    marginBottom: 4,
  },
  tagText: {
    fontSize: 12,
    color: '#374151',
  },
  description: {
    fontSize: 16,
    color: '#374151',
    lineHeight: 24,
    marginBottom: 12,
  },
  contentContainer: {
    marginTop: 12,
  },
  contentTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  content: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
  actionsContainer: {
    backgroundColor: 'white',
    padding: 16,
    marginBottom: 8,
  },
  scheduleButton: {
    backgroundColor: '#2563eb',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  scheduleButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  logsContainer: {
    backgroundColor: 'white',
    padding: 16,
  },
  logsTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  emptyLogs: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  emptyLogsText: {
    fontSize: 16,
    color: '#6b7280',
    marginBottom: 8,
  },
  emptyLogsSubtext: {
    fontSize: 14,
    color: '#9ca3af',
    textAlign: 'center',
  },
  logCard: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
  },
  logHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  logDate: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    flex: 1,
    marginRight: 8,
  },
  completedDate: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 12,
  },
  logActions: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  completedBadge: {
    backgroundColor: '#dcfce7',
  },
  scheduledBadge: {
    backgroundColor: '#dbeafe',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
  },
  completedText: {
    color: '#166534',
  },
  scheduledText: {
    color: '#1e40af',
  },
  sessionDescription: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 8,
  },
  sessionDuration: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 4,
  },
  scheduledDate: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 12,
  },
  sessionActions: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  completeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#f0fdf4',
    borderRadius: 6,
    flex: 1,
    justifyContent: 'center',
  },
  completeButtonText: {
    color: '#10b981',
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 4,
  },
  notesButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#f9fafb',
    borderRadius: 6,
    flex: 1,
    justifyContent: 'center',
  },
  notesButtonText: {
    color: '#6b7280',
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 4,
  },
  notesContainer: {
    backgroundColor: '#f9fafb',
    padding: 12,
    borderRadius: 6,
  },
  notesLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6b7280',
    marginBottom: 4,
  },
  notesText: {
    fontSize: 14,
    color: '#374151',
  },
});