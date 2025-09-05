import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import * as DocumentPicker from 'expo-document-picker';
import { useAuthSafe } from '../contexts/AuthContext';
const API_BASE_URL = 'http://192.168.1.157:3001';
const PARSER_API_URL = 'http://192.168.1.157:8000';

interface ParsedProgram {
  title: string;
  description?: string;
  type: string;
  sessions: Array<{
    title: string;
    description: string;
    data: Record<string, any>;
    order: number;
  }>;
  metadata: Record<string, any>;
}

export default function CreateProgramScreen() {
  const navigation = useNavigation();
  const { user } = useAuthSafe();
  const [loading, setLoading] = useState(false);
            const [formData, setFormData] = useState({
            title: '',
            description: '',  // This is the README - the actual program content
            content: '',      // The actual program material
            type: 'general',
            isPublic: true,
            tags: [] as string[],
          });
          const [tagInput, setTagInput] = useState('');
  const [parsedProgram, setParsedProgram] = useState<ParsedProgram | null>(null);
  const [fileUpload, setFileUpload] = useState<{
    file: any;
    isUploading: boolean;
    error: string | null;
  }>({
    file: null,
    isUploading: false,
    error: null
  });

  const programTypes = [
    { value: 'general', label: 'General' },
    { value: 'sport', label: 'Sport' },
    { value: 'fitness', label: 'Fitness' },
    { value: 'workout', label: 'Workout' },
    { value: 'nutrition', label: 'Nutrition' },
    { value: 'diet', label: 'Diet' },
    { value: 'learning', label: 'Learning' },
    { value: 'study', label: 'Study' },
    { value: 'education', label: 'Education' },
    { value: 'personal', label: 'Personal' },
    { value: 'lifestyle', label: 'Lifestyle' },
    { value: 'hobby', label: 'Hobby' },
    { value: 'music', label: 'Music' },
    { value: 'art', label: 'Art' },
    { value: 'business', label: 'Business' },
    { value: 'work', label: 'Work' }
  ];

  const getFileIcon = (filename: string) => {
    const ext = filename.split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'xlsx':
      case 'xls':
        return <Ionicons name="document-text" size={32} color="#10B981" />;
      case 'pdf':
        return <Ionicons name="document" size={32} color="#EF4444" />;
      case 'csv':
        return <Ionicons name="grid" size={32} color="#3B82F6" />;
      default:
        return <Ionicons name="document-outline" size={32} color="#6B7280" />;
    }
  };

  const pickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
          'application/vnd.ms-excel', // .xls
          'application/pdf', // .pdf
          'text/csv', // .csv
        ],
        copyToCacheDirectory: true,
      });

      if (result.canceled) {
        return;
      }

      const file = result.assets[0];
      
      // Validate file size (10MB limit)
      if (file.size && file.size > 10 * 1024 * 1024) {
        setFileUpload(prev => ({
          ...prev,
          error: 'File size too large. Please upload files smaller than 10MB.'
        }));
        return;
      }

      setFileUpload(prev => ({
        ...prev,
        file,
        error: null,
        isUploading: true
      }));

      await parseFile(file);
    } catch (error) {
      console.error('Document picker error:', error);
      setFileUpload(prev => ({
        ...prev,
        error: 'Failed to pick document. Please try again.'
      }));
    }
  };

  const parseFile = async (file: any) => {
    try {
      // Create form data for file upload
      const formData = new FormData();
      formData.append('file', {
        uri: file.uri,
        type: file.mimeType || 'application/octet-stream',
        name: file.name,
      } as any);

      // Parse file using Python service
      const response = await fetch(`${PARSER_API_URL}/parse`, {
        method: 'POST',
        body: formData,
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      const data = await response.json();

      if (response.ok && data.success) {
        const parsed = data.data;
        setParsedProgram(parsed);
        
                        // Auto-fill form with parsed data
                setFormData(prev => ({
                  ...prev,
                  title: parsed.title,
                  description: parsed.description || '',  // Brief overview
                  content: parsed.content || '',  // The actual program content
                  type: parsed.type
                }));

        setFileUpload(prev => ({
          ...prev,
          isUploading: false,
          error: null
        }));
      } else {
        throw new Error(data.error || 'Failed to parse file');
      }
    } catch (error: any) {
      console.error('File parsing error:', error);
      setFileUpload(prev => ({
        ...prev,
        isUploading: false,
        error: error.message || 'Failed to parse file. Please try again.'
      }));
    }
  };

            const addTag = () => {
            if (tagInput.trim() && !formData.tags.includes(tagInput.trim())) {
              setFormData(prev => ({ ...prev, tags: [...prev.tags, tagInput.trim()] }));
              setTagInput('');
            }
          };

          const removeTag = (tagToRemove: string) => {
            setFormData(prev => ({ ...prev, tags: prev.tags.filter(tag => tag !== tagToRemove) }));
          };

          const clearFile = () => {
            setFileUpload({
              file: null,
              isUploading: false,
              error: null
            });
            setParsedProgram(null);
          };

  const handleInputChange = (field: string, value: string | boolean) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async () => {
    if (!formData.title.trim()) {
      Alert.alert('Error', 'Please enter a program title');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/programs`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...formData,
          ownerId: 'cmf3371ci00013qy5l10x5say', // Using real user ID for now
          sessions: parsedProgram?.sessions || []
        }),
      });

      const data = await response.json();

      if (response.ok) {
        Alert.alert('Success', 'Program created successfully!', [
          { text: 'OK', onPress: () => navigation.goBack() }
        ]);
      } else {
        Alert.alert('Error', data.error || 'Failed to create program');
      }
    } catch (error) {
      console.error('Failed to create program:', error);
      Alert.alert('Error', 'Failed to create program. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getTypeColor = (type: string) => {
    const typeColors: { [key: string]: string } = {
      'sport': '#10B981',
      'fitness': '#10B981',
      'workout': '#10B981',
      'nutrition': '#F59E0B',
      'diet': '#F59E0B',
      'meal': '#F59E0B',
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

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={24} color="#374151" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Create Program</Text>
          <View style={styles.placeholder} />
        </View>

        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          {/* File Upload Section */}
          <View style={styles.uploadSection}>
            <Text style={styles.sectionTitle}>Import from File (Optional)</Text>
            <Text style={styles.sectionDescription}>
              Upload Excel, PDF, or CSV files to automatically import program data
            </Text>
            
            {fileUpload.file ? (
              <View style={styles.fileInfo}>
                <View style={styles.fileHeader}>
                  {getFileIcon(fileUpload.file.name)}
                  <View style={styles.fileDetails}>
                    <Text style={styles.fileName}>{fileUpload.file.name}</Text>
                    <Text style={styles.fileSize}>
                      {fileUpload.file.size ? `${(fileUpload.file.size / 1024 / 1024).toFixed(2)} MB` : 'Unknown size'}
                    </Text>
                  </View>
                </View>
                
                {parsedProgram && (
                  <View style={styles.successMessage}>
                    <Ionicons name="checkmark-circle" size={20} color="#10B981" />
                    <Text style={styles.successText}>
                      File parsed successfully! Found {parsedProgram.sessions.length} sessions
                    </Text>
                  </View>
                )}
                
                <TouchableOpacity
                  style={styles.removeButton}
                  onPress={clearFile}
                >
                  <Ionicons name="trash-outline" size={16} color="#EF4444" />
                  <Text style={styles.removeButtonText}>Remove File</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                style={styles.uploadButton}
                onPress={pickDocument}
                disabled={fileUpload.isUploading}
              >
                <Ionicons name="cloud-upload-outline" size={32} color="#6B7280" />
                <Text style={styles.uploadButtonText}>Choose File</Text>
                <Text style={styles.uploadButtonSubtext}>
                  Excel, PDF, or CSV files
                </Text>
              </TouchableOpacity>
            )}
            
            {fileUpload.isUploading && (
              <View style={styles.uploadingState}>
                <ActivityIndicator color="#3B82F6" size="small" />
                <Text style={styles.uploadingText}>Parsing file...</Text>
              </View>
            )}
            
            {fileUpload.error && (
              <View style={styles.errorMessage}>
                <Ionicons name="alert-circle" size={16} color="#EF4444" />
                <Text style={styles.errorText}>{fileUpload.error}</Text>
              </View>
            )}
          </View>

          {/* Form */}
          <View style={styles.form}>
            {/* Title */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Program Title *</Text>
              <TextInput
                style={styles.textInput}
                value={formData.title}
                onChangeText={(text) => handleInputChange('title', text)}
                placeholder="Enter program title..."
                placeholderTextColor="#9CA3AF"
              />
            </View>

                                {/* Description */}
                    <View style={styles.inputGroup}>
                      <Text style={styles.label}>Description</Text>
                      <TextInput
                        style={[styles.textInput, styles.textArea]}
                        value={formData.description}
                        onChangeText={(text) => handleInputChange('description', text)}
                        placeholder="Brief overview of your program..."
                        placeholderTextColor="#9CA3AF"
                        multiline
                        numberOfLines={3}
                        textAlignVertical="top"
                      />
                    </View>

                    {/* Program Content */}
                    <View style={styles.inputGroup}>
                      <Text style={styles.label}>Program Content *</Text>
                      <TextInput
                        style={[styles.textInput, styles.textArea]}
                        value={formData.content}
                        onChangeText={(text) => handleInputChange('content', text)}
                        placeholder="Enter the actual program: exercises, series, reps, instructions, etc..."
                        placeholderTextColor="#9CA3AF"
                        multiline
                        numberOfLines={8}
                        textAlignVertical="top"
                      />
                      <Text style={styles.helpText}>
                        The actual program content: exercises, series, reps, instructions, etc.
                      </Text>
                    </View>

                                {/* Type */}
                    <View style={styles.inputGroup}>
                      <Text style={styles.label}>Program Type</Text>
                      <View style={styles.typeContainer}>
                        {programTypes.map((type) => (
                          <TouchableOpacity
                            key={type.value}
                            style={[
                              styles.typeButton,
                              formData.type === type.value && {
                                backgroundColor: getTypeColor(type.value),
                                borderColor: getTypeColor(type.value),
                              }
                            ]}
                            onPress={() => handleInputChange('type', type.value)}
                          >
                            <Text
                              style={[
                                styles.typeButtonText,
                                formData.type === type.value && styles.typeButtonTextActive
                              ]}
                            >
                              {type.label}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>

                    {/* Tags */}
                    <View style={styles.inputGroup}>
                      <Text style={styles.label}>Tags</Text>
                      <View style={styles.tagInputContainer}>
                        <TextInput
                          style={styles.tagInput}
                          value={tagInput}
                          onChangeText={setTagInput}
                          placeholder="Add a tag..."
                          placeholderTextColor="#9CA3AF"
                          onSubmitEditing={addTag}
                        />
                        <TouchableOpacity
                          style={styles.addTagButton}
                          onPress={addTag}
                        >
                          <Ionicons name="add" size={20} color="white" />
                        </TouchableOpacity>
                      </View>
                      {formData.tags.length > 0 && (
                        <View style={styles.tagsContainer}>
                          {formData.tags.map(tag => (
                            <View key={tag} style={styles.tagItem}>
                              <Text style={styles.tagText}>{tag}</Text>
                              <TouchableOpacity
                                onPress={() => removeTag(tag)}
                                style={styles.removeTagButton}
                              >
                                <Ionicons name="close" size={16} color="#EF4444" />
                              </TouchableOpacity>
                            </View>
                          ))}
                        </View>
                      )}
                    </View>

            {/* Public/Private */}
            <View style={styles.inputGroup}>
              <TouchableOpacity
                style={styles.checkboxContainer}
                onPress={() => handleInputChange('isPublic', !formData.isPublic)}
              >
                <View style={[styles.checkbox, formData.isPublic && styles.checkboxChecked]}>
                  {formData.isPublic && (
                    <Ionicons name="checkmark" size={16} color="white" />
                  )}
                </View>
                <Text style={styles.checkboxLabel}>
                  Make this program public (visible to other users)
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Submit Button */}
          <TouchableOpacity
            style={[styles.submitButton, (!formData.title.trim() || loading) && styles.submitButtonDisabled]}
            onPress={handleSubmit}
            disabled={!formData.title.trim() || loading}
          >
            {loading ? (
              <ActivityIndicator color="white" size="small" />
            ) : (
              <>
                <Ionicons name="save" size={20} color="white" />
                <Text style={styles.submitButtonText}>Create Program</Text>
              </>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  keyboardView: {
    flex: 1,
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
  placeholder: {
    width: 40,
  },
  scrollView: {
    flex: 1,
    padding: 20,
  },
  uploadSection: {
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
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  sectionDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 20,
  },
  uploadButton: {
    borderWidth: 2,
    borderColor: '#D1D5DB',
    borderStyle: 'dashed',
    borderRadius: 12,
    padding: 32,
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
  },
  uploadButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginTop: 12,
  },
  uploadButtonSubtext: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 4,
  },
  fileInfo: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 16,
    backgroundColor: '#F9FAFB',
  },
  fileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  fileDetails: {
    marginLeft: 12,
    flex: 1,
  },
  fileName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#111827',
  },
  fileSize: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 2,
  },
  successMessage: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#D1FAE5',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  successText: {
    fontSize: 14,
    color: '#065F46',
    marginLeft: 8,
    flex: 1,
  },
  removeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  removeButtonText: {
    fontSize: 14,
    color: '#EF4444',
    marginLeft: 4,
  },
  uploadingState: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  uploadingText: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 8,
  },
  errorMessage: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    padding: 12,
    borderRadius: 8,
    marginTop: 16,
  },
  errorText: {
    fontSize: 14,
    color: '#991B1B',
    marginLeft: 8,
    flex: 1,
  },
  form: {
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
  inputGroup: {
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#111827',
    backgroundColor: 'white',
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  typeContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typeButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: 'white',
  },
  typeButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  typeButtonTextActive: {
    color: 'white',
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#3B82F6',
    borderColor: '#3B82F6',
  },
  checkboxLabel: {
    fontSize: 16,
    color: '#374151',
    flex: 1,
  },
  submitButton: {
    backgroundColor: '#3B82F6',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    marginBottom: 20,
    gap: 8,
  },
  submitButtonDisabled: {
    backgroundColor: '#9CA3AF',
  },
            submitButtonText: {
            color: 'white',
            fontSize: 16,
            fontWeight: '600',
          },
          helpText: {
            fontSize: 12,
            color: '#6B7280',
            marginTop: 4,
            fontStyle: 'italic',
          },
          tagInputContainer: {
            flexDirection: 'row',
            alignItems: 'center',
            marginBottom: 12,
          },
          tagInput: {
            flex: 1,
            borderWidth: 1,
            borderColor: '#D1D5DB',
            borderRadius: 8,
            padding: 12,
            fontSize: 16,
            color: '#111827',
            backgroundColor: 'white',
            marginRight: 8,
          },
          addTagButton: {
            backgroundColor: '#3B82F6',
            width: 44,
            height: 44,
            borderRadius: 8,
            alignItems: 'center',
            justifyContent: 'center',
          },
          tagsContainer: {
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: 8,
          },
          tagItem: {
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: '#E5E7EB',
            paddingHorizontal: 12,
            paddingVertical: 6,
            borderRadius: 16,
          },
          tagText: {
            fontSize: 14,
            color: '#374151',
            marginRight: 4,
          },
          removeTagButton: {
            padding: 2,
          },
});
