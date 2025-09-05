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
import { useAuth } from '../contexts/AuthContext';
import { Program, Folder, Log } from '../types';
import axios from 'axios';
import { Ionicons } from '@expo/vector-icons';

type TabType = 'programs' | 'folders' | 'logs';

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>('programs');
  const [programs, setPrograms] = useState<Program[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [logs, setLogs] = useState<Log[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [programsRes, foldersRes, logsRes] = await Promise.all([
        axios.get('http://localhost:3001/api/programs/my'),
        axios.get('http://localhost:3001/api/folders/my'),
        axios.get('http://localhost:3001/api/logs/my'),
      ]);

      setPrograms(programsRes.data);
      setFolders(foldersRes.data);
      setLogs(logsRes.data);
    } catch (error) {
      console.error('Failed to fetch data:', error);
      Alert.alert('Error', 'Failed to load your data');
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
        { text: 'Logout', onPress: logout },
      ]
    );
  };

  const renderPrograms = () => (
    <View style={styles.tabContent}>
      {programs.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="document-outline" size={48} color="#9ca3af" />
          <Text style={styles.emptyStateText}>No programs yet</Text>
          <Text style={styles.emptyStateSubtext}>
            Create your first program to get started
          </Text>
        </View>
      ) : (
        programs.map((program) => (
          <View key={program.id} style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>{program.title}</Text>
              <View style={styles.cardMeta}>
                <Text style={styles.cardMetaText}>
                  {program.isPublic ? 'Public' : 'Private'}
                </Text>
                <Text style={styles.cardMetaText}>
                  {program.sessions.length} sessions
                </Text>
              </View>
            </View>
            <Text style={styles.cardDescription} numberOfLines={2}>
              {program.description}
            </Text>
            <View style={styles.cardFooter}>
              <Text style={styles.cardDate}>
                {new Date(program.createdAt).toLocaleDateString()}
              </Text>
              <View style={styles.cardStats}>
                <Ionicons name="heart" size={16} color="#ef4444" />
                <Text style={styles.cardStatsText}>{program.likes}</Text>
              </View>
            </View>
          </View>
        ))
      )}
    </View>
  );

  const renderFolders = () => (
    <View style={styles.tabContent}>
      {folders.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="folder-outline" size={48} color="#9ca3af" />
          <Text style={styles.emptyStateText}>No folders yet</Text>
          <Text style={styles.emptyStateSubtext}>
            Create folders to organize your programs
          </Text>
        </View>
      ) : (
        folders.map((folder) => (
          <View key={folder.id} style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>{folder.title}</Text>
              <View style={styles.cardMeta}>
                <Text style={styles.cardMetaText}>
                  {folder.programs.length} programs
                </Text>
                <Text style={styles.cardMetaText}>
                  {folder.subFolders.length} sub-folders
                </Text>
              </View>
            </View>
            {folder.readme && (
              <Text style={styles.cardDescription} numberOfLines={2}>
                {folder.readme}
              </Text>
            )}
            <View style={styles.cardFooter}>
              <Text style={styles.cardDate}>
                {new Date(folder.createdAt).toLocaleDateString()}
              </Text>
            </View>
          </View>
        ))
      )}
    </View>
  );

  const renderLogs = () => (
    <View style={styles.tabContent}>
      {logs.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="checkmark-circle-outline" size={48} color="#9ca3af" />
          <Text style={styles.emptyStateText}>No activity logs yet</Text>
          <Text style={styles.emptyStateSubtext}>
            Complete sessions to see your progress
          </Text>
        </View>
      ) : (
        logs.map((log) => (
          <View key={log.id} style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>{log.session.title}</Text>
              <View style={styles.cardMeta}>
                <Text style={styles.cardMetaText}>
                  {log.session.program.title}
                </Text>
                <View style={styles.completionStatus}>
                  <Ionicons
                    name={log.completed ? 'checkmark-circle' : 'time-outline'}
                    size={16}
                    color={log.completed ? '#10b981' : '#f59e0b'}
                  />
                  <Text
                    style={[
                      styles.completionText,
                      { color: log.completed ? '#10b981' : '#f59e0b' },
                    ]}
                  >
                    {log.completed ? 'Completed' : 'In Progress'}
                  </Text>
                </View>
              </View>
            </View>
            {log.notes && (
              <Text style={styles.cardDescription} numberOfLines={2}>
                {log.notes}
              </Text>
            )}
            <View style={styles.cardFooter}>
              <Text style={styles.cardDate}>
                {new Date(log.createdAt).toLocaleDateString()}
              </Text>
            </View>
          </View>
        ))
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.userInfo}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {user?.name?.charAt(0).toUpperCase() || 'U'}
            </Text>
          </View>
          <View style={styles.userDetails}>
            <Text style={styles.userName}>{user?.name}</Text>
            <Text style={styles.userEmail}>{user?.email}</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={24} color="#6b7280" />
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
            Programs ({programs.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'folders' && styles.activeTab]}
          onPress={() => setActiveTab('folders')}
        >
          <Text
            style={[styles.tabText, activeTab === 'folders' && styles.activeTabText]}
          >
            Folders ({folders.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'logs' && styles.activeTab]}
          onPress={() => setActiveTab('logs')}
        >
          <Text
            style={[styles.tabText, activeTab === 'logs' && styles.activeTabText]}
          >
            Activity ({logs.length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {activeTab === 'programs' && renderPrograms()}
        {activeTab === 'folders' && renderFolders()}
        {activeTab === 'logs' && renderLogs()}
      </ScrollView>

      {/* Floating Action Button */}
      <TouchableOpacity style={styles.fab}>
        <Ionicons name="add" size={24} color="white" />
      </TouchableOpacity>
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
    padding: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#2563eb',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
  },
  userDetails: {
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
  logoutButton: {
    padding: 8,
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
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: '#2563eb',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6b7280',
  },
  activeTabText: {
    color: '#2563eb',
    fontWeight: '600',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  tabContent: {
    flex: 1,
  },
  card: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    flex: 1,
    marginRight: 8,
  },
  cardMeta: {
    alignItems: 'flex-end',
  },
  cardMetaText: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 2,
  },
  cardDescription: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 12,
    lineHeight: 20,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardDate: {
    fontSize: 12,
    color: '#9ca3af',
  },
  cardStats: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardStatsText: {
    fontSize: 12,
    color: '#6b7280',
    marginLeft: 4,
  },
  completionStatus: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  completionText: {
    fontSize: 12,
    marginLeft: 4,
    fontWeight: '500',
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
  fab: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#2563eb',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
});
