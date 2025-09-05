import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Alert,
  SafeAreaView,
} from 'react-native';
import { useAuthSafe } from '../contexts/AuthContext';
import { Program, Plan } from '../types/index';
import axios from 'axios';
import { Ionicons } from '@expo/vector-icons';

type TabType = 'programs' | 'plans';

export default function ProfileScreen({ navigation }: any) {
  const { user, token, logout } = useAuthSafe();
  const [activeTab, setActiveTab] = useState<TabType>('programs');
  const [programs, setPrograms] = useState<Program[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (user && token) {
      fetchData();
    }
  }, [user, token]);

  const fetchData = async () => {
    if (!user || !token) return;
    
    setLoading(true);
    try {
      const [programsRes, plansRes] = await Promise.all([
        axios.get('http://192.168.1.157:3001/api/programs?ownerId=me', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }),
        axios.get('http://192.168.1.157:3001/api/plans', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }),
      ]);

      setPrograms(programsRes.data || []);
      setPlans(plansRes.data || []);
    } catch (error: any) {
      console.error('Failed to fetch data:', error);
      Alert.alert('Error', 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Logout', style: 'destructive', onPress: logout }
      ]
    );
  };

  const renderProgramCard = (program: Program) => (
    <TouchableOpacity
      key={program.id}
      style={styles.programCard}
      onPress={() => navigation.navigate('ProgramDetail', { programId: program.id })}
    >
      <View style={styles.programHeader}>
        <View style={styles.programIcon}>
          <Ionicons name="document-text" size={20} color="#6B7280" />
        </View>
        <View style={styles.programInfo}>
          <Text style={styles.programTitle}>{program.title}</Text>
          {program.description && (
            <Text style={styles.programDescription} numberOfLines={2}>
              {program.description}
            </Text>
          )}
        </View>
      </View>
      <View style={styles.programMeta}>
        <View style={styles.programTags}>
          {program.type !== 'general' && (
            <View style={[styles.typeTag, { backgroundColor: getTagInfo(program.type).bg }]}>
              <Text style={[styles.typeTagText, { color: getTagInfo(program.type).text }]}>
                {program.type}
              </Text>
            </View>
          )}
          {program.tags.slice(0, 2).map((tag, index) => (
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
    </TouchableOpacity>
  );

  const renderPlanCard = (plan: Plan) => (
    <TouchableOpacity
      key={plan.id} 
      style={styles.programCard}
      onPress={() => navigation.navigate('PlanDetail', { planId: plan.id })}
    >
      <View style={styles.programHeader}>
        <View style={styles.programIcon}>
          <Ionicons name="folder" size={20} color="#6B7280" />
        </View>
        <View style={styles.programInfo}>
          <Text style={styles.programTitle}>{plan.title}</Text>
          {plan.description && (
            <Text style={styles.programDescription} numberOfLines={2}>
              {plan.description}
            </Text>
          )}
        </View>
      </View>
      <View style={styles.programMeta}>
        <View style={styles.programTags}>
          <Text style={styles.planProgramCount}>
            {plan.programs.length} programs
          </Text>
        </View>
        <Text style={styles.planDate}>
          Updated {new Date(plan.updatedAt).toLocaleDateString()}
        </Text>
      </View>
    </TouchableOpacity>
  );

  const renderPrograms = () => (
    <View style={styles.content}>
      {programs.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="document-outline" size={48} color="#9ca3af" />
          <Text style={styles.emptyStateText}>No programs yet</Text>
          <Text style={styles.emptyStateSubtext}>
            Create your first program to get started
          </Text>
        </View>
      ) : (
        programs.map(renderProgramCard)
      )}
    </View>
  );

  const renderPlans = () => (
    <View style={styles.content}>
      {plans.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="folder-outline" size={48} color="#9ca3af" />
          <Text style={styles.emptyStateText}>No plans yet</Text>
          <Text style={styles.emptyStateSubtext}>
            Create plans to organize your programs
          </Text>
        </View>
      ) : (
        plans.map(renderPlanCard)
      )}
    </View>
  );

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
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.profileInfo}>
            <View style={styles.avatar}>
              <Ionicons name="person" size={32} color="#6B7280" />
            </View>
            <View style={styles.userInfo}>
              <Text style={styles.userName}>{user?.name}</Text>
              <Text style={styles.userEmail}>{user?.email}</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.settingsButton} onPress={handleLogout}>
            <Ionicons name="settings-outline" size={24} color="#6B7280" />
          </TouchableOpacity>
        </View>

        {/* Create Buttons */}
        <View style={styles.createButtons}>
          <TouchableOpacity
            style={styles.createButton}
            onPress={() => navigation.navigate('CreateProgram')}
          >
            <Ionicons name="add-outline" size={20} color="#6B7280" />
            <Text style={styles.createButtonText}>Create Program</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.createButton}
            onPress={() => navigation.navigate('CreatePlan')}
          >
            <Ionicons name="folder-outline" size={20} color="#6B7280" />
            <Text style={styles.createButtonText}>Create Plan</Text>
          </TouchableOpacity>
        </View>

        {/* Tabs */}
        <View style={styles.tabs}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'programs' && styles.activeTab]}
            onPress={() => setActiveTab('programs')}
          >
            <Text
              style={[styles.tabText, activeTab === 'programs' && styles.activeTabText]}
            >
              Programs
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'plans' && styles.activeTab]}
            onPress={() => setActiveTab('plans')}
          >
            <Text
              style={[styles.tabText, activeTab === 'plans' && styles.activeTabText]}
            >
              Plans
            </Text>
          </TouchableOpacity>
        </View>

        {/* Content */}
        <View style={styles.tabContent}>
          {activeTab === 'programs' && renderPrograms()}
          {activeTab === 'plans' && renderPlans()}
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
  scrollView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  profileInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  userEmail: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 2,
  },
  settingsButton: {
    padding: 8,
  },
  createButtons: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    gap: 12,
  },
  createButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#f3f4f6',
    borderRadius: 8,
  },
  createButtonText: {
    marginLeft: 8,
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  tab: {
    flex: 1,
    paddingVertical: 16,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    borderBottomColor: '#2563eb',
  },
  tabText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#6b7280',
  },
  activeTabText: {
    color: '#2563eb',
  },
  tabContent: {
    flex: 1,
  },
  content: {
    padding: 16,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  emptyStateText: {
    fontSize: 18,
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
  programCard: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  programHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  programIcon: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  programInfo: {
    flex: 1,
  },
  programTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  programDescription: {
    fontSize: 14,
    color: '#6b7280',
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
  planProgramCount: {
    fontSize: 14,
    color: '#6b7280',
  },
  planDate: {
    fontSize: 12,
    color: '#9ca3af',
  },
});