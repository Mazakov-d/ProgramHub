import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { Program } from '../types';
import axios from 'axios';
import { Ionicons } from '@expo/vector-icons';

type SortOption = 'newest' | 'oldest' | 'likes' | 'title';
type FilterOption = 'all' | 'public' | 'private';

export default function SearchScreen() {
  const [searchQuery, setSearchQuery] = useState('');
  const [programs, setPrograms] = useState<Program[]>([]);
  const [filteredPrograms, setFilteredPrograms] = useState<Program[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [filterBy, setFilterBy] = useState<FilterOption>('all');

  useEffect(() => {
    fetchPrograms();
  }, []);

  useEffect(() => {
    filterAndSortPrograms();
  }, [programs, searchQuery, sortBy, filterBy]);

  const fetchPrograms = async () => {
    setLoading(true);
    try {
      const response = await axios.get('http://localhost:3001/api/programs');
      setPrograms(response.data);
    } catch (error) {
      console.error('Failed to fetch programs:', error);
      Alert.alert('Error', 'Failed to load programs');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchPrograms();
    setRefreshing(false);
  };

  const filterAndSortPrograms = () => {
    let filtered = [...programs];

    // Apply search filter
    if (searchQuery.trim()) {
      filtered = filtered.filter(
        (program) =>
          program.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          program.description.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Apply visibility filter
    if (filterBy === 'public') {
      filtered = filtered.filter((program) => program.isPublic);
    } else if (filterBy === 'private') {
      filtered = filtered.filter((program) => !program.isPublic);
    }

    // Apply sorting
    switch (sortBy) {
      case 'newest':
        filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        break;
      case 'oldest':
        filtered.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
        break;
      case 'likes':
        filtered.sort((a, b) => b.likes - a.likes);
        break;
      case 'title':
        filtered.sort((a, b) => a.title.localeCompare(b.title));
        break;
    }

    setFilteredPrograms(filtered);
  };

  const handleLike = async (programId: string) => {
    try {
      await axios.post(`http://localhost:3001/api/programs/${programId}/like`);
      // Refresh programs to get updated like count
      fetchPrograms();
    } catch (error) {
      console.error('Failed to like program:', error);
      Alert.alert('Error', 'Failed to like program');
    }
  };

  const handleFork = async (programId: string) => {
    try {
      await axios.post(`http://localhost:3001/api/programs/${programId}/fork`);
      Alert.alert('Success', 'Program forked successfully!');
      // Refresh programs to show the new forked program
      fetchPrograms();
    } catch (error) {
      console.error('Failed to fork program:', error);
      Alert.alert('Error', 'Failed to fork program');
    }
  };

  const renderSortButton = (option: SortOption, label: string) => (
    <TouchableOpacity
      style={[styles.sortButton, sortBy === option && styles.activeSortButton]}
      onPress={() => setSortBy(option)}
    >
      <Text
        style={[styles.sortButtonText, sortBy === option && styles.activeSortButtonText]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );

  const renderFilterButton = (option: FilterOption, label: string) => (
    <TouchableOpacity
      style={[styles.filterButton, filterBy === option && styles.activeFilterButton]}
      onPress={() => setFilterBy(option)}
    >
      <Text
        style={[styles.filterButtonText, filterBy === option && styles.activeFilterButtonText]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );

  const renderProgramCard = (program: Program) => (
    <View key={program.id} style={styles.programCard}>
      <View style={styles.cardHeader}>
        <View style={styles.cardTitleContainer}>
          <Text style={styles.cardTitle}>{program.title}</Text>
          <View style={styles.visibilityBadge}>
            <Ionicons
              name={program.isPublic ? 'globe' : 'lock-closed'}
              size={12}
              color={program.isPublic ? '#10b981' : '#6b7280'}
            />
            <Text
              style={[
                styles.visibilityText,
                { color: program.isPublic ? '#10b981' : '#6b7280' },
              ]}
            >
              {program.isPublic ? 'Public' : 'Private'}
            </Text>
          </View>
        </View>
        <View style={styles.cardMeta}>
          <Text style={styles.cardMetaText}>
            {program.sessions.length} sessions
          </Text>
          <Text style={styles.cardMetaText}>
            {program.forks.length} forks
          </Text>
        </View>
      </View>

      <Text style={styles.cardDescription} numberOfLines={3}>
        {program.description}
      </Text>

      <View style={styles.cardFooter}>
        <View style={styles.cardInfo}>
          <Text style={styles.cardDate}>
            {new Date(program.createdAt).toLocaleDateString()}
          </Text>
          <Text style={styles.cardOwner}>by {program.owner.name}</Text>
        </View>

        <View style={styles.cardActions}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => handleLike(program.id)}
          >
            <Ionicons name="heart" size={16} color="#ef4444" />
            <Text style={styles.actionButtonText}>{program.likes}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => handleFork(program.id)}
          >
            <Ionicons name="git-branch" size={16} color="#2563eb" />
            <Text style={styles.actionButtonText}>Fork</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Search Header */}
      <View style={styles.searchHeader}>
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color="#6b7280" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search programs..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor="#9ca3af"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity
              style={styles.clearButton}
              onPress={() => setSearchQuery('')}
            >
              <Ionicons name="close-circle" size={20} color="#6b7280" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Filters and Sort */}
      <View style={styles.filtersContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.filterRow}>
            <Text style={styles.filterLabel}>Sort by:</Text>
            {renderSortButton('newest', 'Newest')}
            {renderSortButton('oldest', 'Oldest')}
            {renderSortButton('likes', 'Most Liked')}
            {renderSortButton('title', 'Title')}
          </View>
        </ScrollView>

        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.filterRow}>
            <Text style={styles.filterLabel}>Filter:</Text>
            {renderFilterButton('all', 'All')}
            {renderFilterButton('public', 'Public')}
            {renderFilterButton('private', 'Private')}
          </View>
        </ScrollView>
      </View>

      {/* Results Count */}
      <View style={styles.resultsHeader}>
        <Text style={styles.resultsText}>
          {filteredPrograms.length} program{filteredPrograms.length !== 1 ? 's' : ''} found
        </Text>
      </View>

      {/* Programs List */}
      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {loading ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Loading programs...</Text>
          </View>
        ) : filteredPrograms.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="search-outline" size={48} color="#9ca3af" />
            <Text style={styles.emptyStateText}>
              {searchQuery.trim() ? 'No programs found' : 'No programs available'}
            </Text>
            <Text style={styles.emptyStateSubtext}>
              {searchQuery.trim()
                ? 'Try adjusting your search terms or filters'
                : 'Check back later for new programs'}
            </Text>
          </View>
        ) : (
          filteredPrograms.map(renderProgramCard)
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
  searchHeader: {
    backgroundColor: 'white',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 16,
    color: '#111827',
  },
  clearButton: {
    padding: 4,
  },
  filtersContainer: {
    backgroundColor: 'white',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  filterLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginRight: 12,
  },
  sortButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#f3f4f6',
    marginRight: 8,
  },
  activeSortButton: {
    backgroundColor: '#2563eb',
  },
  sortButtonText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6b7280',
  },
  activeSortButtonText: {
    color: 'white',
  },
  filterButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#f3f4f6',
    marginRight: 8,
  },
  activeFilterButton: {
    backgroundColor: '#10b981',
  },
  filterButtonText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6b7280',
  },
  activeFilterButtonText: {
    color: 'white',
  },
  resultsHeader: {
    backgroundColor: 'white',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  resultsText: {
    fontSize: 14,
    color: '#6b7280',
  },
  content: {
    flex: 1,
    padding: 16,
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
  programCard: {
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
  cardTitleContainer: {
    flex: 1,
    marginRight: 8,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  visibilityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  visibilityText: {
    fontSize: 10,
    fontWeight: '500',
    marginLeft: 4,
    textTransform: 'uppercase',
  },
  cardMeta: {
    alignItems: 'flex-end',
  },
  cardMetaText: {
    fontSize: 11,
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
  cardInfo: {
    flex: 1,
  },
  cardDate: {
    fontSize: 12,
    color: '#9ca3af',
    marginBottom: 2,
  },
  cardOwner: {
    fontSize: 12,
    color: '#6b7280',
    fontStyle: 'italic',
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginLeft: 8,
  },
  actionButtonText: {
    fontSize: 12,
    color: '#6b7280',
    marginLeft: 4,
  },
});
