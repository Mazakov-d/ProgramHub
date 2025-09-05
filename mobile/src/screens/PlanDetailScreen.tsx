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

interface Plan {
  id: string;
  title: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
  ownerId: string;
  owner: {
    id: string;
    name: string;
  };
  programs: Program[];
}

interface Program {
  id: string;
  title: string;
  description?: string;
  content?: string;
  type: string;
  tags: string[];
  isPublic: boolean;
  likes: number;
  createdAt: string;
  updatedAt: string;
  ownerId: string;
  owner: {
    id: string;
    name: string;
  };
  logs?: Log[];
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
}

interface RouteParams {
  planId: string;
}

export default function PlanDetailScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { user, token } = useAuthSafe();
  const { planId } = route.params as RouteParams;

  const [plan, setPlan] = useState<Plan | null>(null);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [editData, setEditData] = useState({
    title: '',
    description: ''
  });
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);

  useEffect(() => {
    if (user && token) {
      fetchPlanData();
    }
  }, [user, token, planId]);

  const fetchPlanData = async () => {
    if (!user || !token || !planId) return;
    
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/plans/${planId}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const planData = await response.json();
        setPlan(planData);
        setPrograms(planData.programs || []);
        setEditData({
          title: planData.title,
          description: planData.description || ''
        });
      } else {
        Alert.alert('Error', 'Failed to load plan');
      }
    } catch (error) {
      console.error('Failed to fetch plan:', error);
      Alert.alert('Error', 'Failed to load plan');
    } finally {
      setLoading(false);
    }
  };

  const handleSavePlan = async () => {
    if (!user || !token || !plan) return;

    try {
      const response = await fetch(`${API_BASE_URL}/api/plans/${planId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(editData),
      });

      if (response.ok) {
        const updatedPlan = await response.json();
        setPlan(updatedPlan);
        setEditing(false);
        Alert.alert('Success', 'Plan updated successfully!');
      } else {
        throw new Error('Failed to update plan');
      }
    } catch (error) {
      console.error('Failed to update plan:', error);
      Alert.alert('Error', 'Failed to update plan');
    }
  };

  const handleDeletePlan = async () => {
    if (!user || !token || !plan) return;

    try {
      const response = await fetch(`${API_BASE_URL}/api/plans/${planId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        Alert.alert('Success', 'Plan deleted successfully!', [
          { text: 'OK', onPress: () => navigation.goBack() }
        ]);
      } else {
        throw new Error('Failed to delete plan');
      }
    } catch (error) {
      console.error('Failed to delete plan:', error);
      Alert.alert('Error', 'Failed to delete plan');
    }
  };

  const handleDeleteProgram = async (programId: string) => {
    if (!user || !token) return;

    try {
      const response = await fetch(`${API_BASE_URL}/api/programs/${programId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        setPrograms(programs.filter(p => p.id !== programId));
        Alert.alert('Success', 'Program deleted successfully!');
      } else {
        throw new Error('Failed to delete program');
      }
    } catch (error) {
      console.error('Failed to delete program:', error);
      Alert.alert('Error', 'Failed to delete program');
    }
  };

  const getProgramStatus = (program: Program) => {
    if (!program.logs || !Array.isArray(program.logs)) return null;
    
    const userLogs = program.logs.filter(log => log.userId === user?.id);
    const completedLogs = userLogs.filter(log => log.completed);
    
    if (completedLogs.length === 0) return null;
    if (completedLogs.length === userLogs.length) return 'completed';
    return 'partial';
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
          <Text style={styles.loadingText}>Loading plan...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!plan) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Plan not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  const isOwner = user?.id === plan.ownerId;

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
          <Text style={styles.headerTitle}>Plan Details</Text>
          {isOwner && (
            <TouchableOpacity
              style={styles.editButton}
              onPress={() => setEditing(!editing)}
            >
              <Ionicons name={editing ? "close" : "create-outline"} size={24} color="#374151" />
            </TouchableOpacity>
          )}
        </View>

        {/* Plan Info */}
        <View style={styles.planInfo}>
          {editing ? (
            <View style={styles.editContainer}>
              <TextInput
                style={styles.editTitle}
                value={editData.title}
                onChangeText={(text) => setEditData({ ...editData, title: text })}
                placeholder="Plan title"
              />
              <TextInput
                style={styles.editDescription}
                value={editData.description}
                onChangeText={(text) => setEditData({ ...editData, description: text })}
                placeholder="Plan description (optional)"
                multiline
                numberOfLines={3}
              />
              <View style={styles.editActions}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={() => {
                    setEditing(false);
                    setEditData({
                      title: plan.title,
                      description: plan.description || ''
                    });
                  }}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.saveButton}
                  onPress={handleSavePlan}
                >
                  <Text style={styles.saveButtonText}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <View>
              <Text style={styles.planTitle}>{plan.title}</Text>
              {plan.description && (
                <Text style={styles.planDescription}>{plan.description}</Text>
              )}
              <View style={styles.planMeta}>
                <Text style={styles.metaText}>
                  {programs.length} program{programs.length !== 1 ? 's' : ''}
                </Text>
                <Text style={styles.metaText}>
                  Created {new Date(plan.createdAt).toLocaleDateString()}
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* Actions */}
        {isOwner && !editing && (
          <View style={styles.actionsContainer}>
            <TouchableOpacity
              style={styles.createButton}
              onPress={() => (navigation as any).navigate('CreateProgram', { planId: plan.id })}
            >
              <Ionicons name="add-outline" size={20} color="white" />
              <Text style={styles.createButtonText}>Add Program</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={styles.deleteButton}
              onPress={() => {
                Alert.alert(
                  'Delete Plan',
                  `Are you sure you want to delete "${plan.title}"? This action cannot be undone.`,
                  [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Delete', style: 'destructive', onPress: handleDeletePlan }
                  ]
                );
              }}
            >
              <Ionicons name="trash-outline" size={20} color="#ef4444" />
              <Text style={styles.deleteButtonText}>Delete Plan</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Programs */}
        <View style={styles.programsContainer}>
          <Text style={styles.programsTitle}>
            Programs ({programs.length})
          </Text>
          
          {programs.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="folder-outline" size={48} color="#9ca3af" />
              <Text style={styles.emptyStateText}>No programs in this plan</Text>
              {isOwner && (
                <TouchableOpacity
                  style={styles.emptyStateButton}
                  onPress={() => (navigation as any).navigate('CreateProgram', { planId: plan.id })}
                >
                  <Text style={styles.emptyStateButtonText}>Add Your First Program</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            programs.map((program) => {
              const status = getProgramStatus(program);
              
              return (
                <TouchableOpacity
                  key={program.id}
                  style={styles.programCard}
                  onPress={() => (navigation as any).navigate('ProgramDetail', { programId: program.id })}
                >
                  <View style={styles.programHeader}>
                    <Text style={styles.programTitle}>{program.title}</Text>
                    {status && (
                      <View style={[
                        styles.statusBadge,
                        status === 'completed' ? styles.completedBadge : styles.partialBadge
                      ]}>
                        <Text style={[
                          styles.statusText,
                          status === 'completed' ? styles.completedText : styles.partialText
                        ]}>
                          {status === 'completed' ? 'Completed' : 'In Progress'}
                        </Text>
                      </View>
                    )}
                  </View>

                  {program.description && (
                    <Text style={styles.programDescription} numberOfLines={2}>
                      {program.description}
                    </Text>
                  )}

                  <View style={styles.programMeta}>
                    <View style={styles.programTags}>
                      {program.type !== 'general' && (
                        <View style={[styles.typeTag, { backgroundColor: getTagInfo(program.type).bg }]}>
                          <Text style={[styles.typeTagText, { color: getTagInfo(program.type).text }]}>
                            {program.type}
                          </Text>
                        </View>
                      )}
                      {program.tags.slice(0, 3).map((tag, index) => (
                        <View key={index} style={styles.tag}>
                          <Text style={styles.tagText}>{tag}</Text>
                        </View>
                      ))}
                    </View>

                    <View style={styles.programStats}>
                      <View style={styles.statItem}>
                        <Ionicons name="heart-outline" size={16} color="#6b7280" />
                        <Text style={styles.statText}>{program.likes}</Text>
                      </View>
                    </View>
                  </View>

                  {isOwner && (
                    <TouchableOpacity
                      style={styles.deleteProgramButton}
                      onPress={(e) => {
                        e.stopPropagation();
                        Alert.alert(
                          'Delete Program',
                          `Are you sure you want to delete "${program.title}"?`,
                          [
                            { text: 'Cancel', style: 'cancel' },
                            { text: 'Delete', style: 'destructive', onPress: () => handleDeleteProgram(program.id) }
                          ]
                        );
                      }}
                    >
                      <Ionicons name="trash-outline" size={16} color="#ef4444" />
                    </TouchableOpacity>
                  )}
                </TouchableOpacity>
              );
            })
          )}
        </View>
      </ScrollView>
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
  editButton: {
    padding: 8,
  },
  planInfo: {
    backgroundColor: 'white',
    padding: 16,
    marginBottom: 8,
  },
  planTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 8,
  },
  planDescription: {
    fontSize: 16,
    color: '#6b7280',
    marginBottom: 12,
    lineHeight: 24,
  },
  planMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metaText: {
    fontSize: 14,
    color: '#9ca3af',
  },
  editContainer: {
    gap: 12,
  },
  editTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    paddingBottom: 8,
  },
  editDescription: {
    fontSize: 16,
    color: '#6b7280',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    paddingBottom: 8,
    textAlignVertical: 'top',
  },
  editActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#f3f4f6',
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#374151',
    fontSize: 16,
    fontWeight: '500',
  },
  saveButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#2563eb',
    borderRadius: 8,
    alignItems: 'center',
  },
  saveButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '500',
  },
  actionsContainer: {
    backgroundColor: 'white',
    padding: 16,
    marginBottom: 8,
    gap: 12,
  },
  createButton: {
    backgroundColor: '#2563eb',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  createButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  deleteButton: {
    backgroundColor: '#fef2f2',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  deleteButtonText: {
    color: '#ef4444',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  programsContainer: {
    backgroundColor: 'white',
    padding: 16,
  },
  programsTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#6b7280',
    marginTop: 12,
    marginBottom: 16,
  },
  emptyStateButton: {
    backgroundColor: '#2563eb',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  emptyStateButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  programCard: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    position: 'relative',
  },
  programHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  programTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    flex: 1,
    marginRight: 8,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  completedBadge: {
    backgroundColor: '#dcfce7',
  },
  partialBadge: {
    backgroundColor: '#fef3c7',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
  },
  completedText: {
    color: '#166534',
  },
  partialText: {
    color: '#92400e',
  },
  programDescription: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 12,
    lineHeight: 20,
  },
  programMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  programTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    flex: 1,
  },
  typeTag: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 6,
    marginBottom: 4,
  },
  typeTagText: {
    fontSize: 12,
    fontWeight: '500',
  },
  tag: {
    backgroundColor: '#f3f4f6',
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
  programStats: {
    flexDirection: 'row',
    gap: 12,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statText: {
    fontSize: 14,
    color: '#6b7280',
  },
  deleteProgramButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    padding: 8,
    backgroundColor: '#fef2f2',
    borderRadius: 6,
  },
});