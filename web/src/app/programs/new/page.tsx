'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { Plus, Save, X, Upload, FileText, FileSpreadsheet, File, FolderOpen } from 'lucide-react';
import axios from 'axios';
import { API_BASE_URL, PARSER_API_URL } from '@/config';
import { Plan } from '@/types';

interface ParsedProgram {
  title: string;
  description?: string;
  type: string;
  content: string;
  metadata: Record<string, any>;
}

export default function NewProgramPage() {
  const router = useRouter();
  const { user, token } = useAuth();
  const [loading, setLoading] = useState(false);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [formData, setFormData] = useState({
    title: '',
    description: '',  // This is the README - the actual program content
    content: '',      // The actual program material
    type: 'general',
    isPublic: true,
    tags: [] as string[],
    planId: ''
  });
  const [tagInput, setTagInput] = useState('');
  const [parsedProgram, setParsedProgram] = useState<ParsedProgram | null>(null);
  const [fileUpload, setFileUpload] = useState<{
    file: File | null;
    isDragOver: boolean;
    isUploading: boolean;
    error: string | null;
  }>({
    file: null,
    isDragOver: false,
    isUploading: false,
    error: null
  });

  useEffect(() => {
    fetchPlans();
  }, [user, token]);

  const fetchPlans = async () => {
    if (!user || !token) return;
    
    try {
      const response = await axios.get(`${API_BASE_URL}/api/plans`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setPlans(response.data);
    } catch (error) {
      console.error('Failed to fetch plans:', error);
    }
  };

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
        return <FileSpreadsheet className="w-8 h-8 text-green-600" />;
      case 'pdf':
        return <File className="w-8 h-8 text-red-600" />;
      case 'csv':
        return <FileText className="w-8 h-8 text-blue-600" />;
      default:
        return <FileText className="w-8 h-8 text-gray-600" />;
    }
  };

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setFileUpload(prev => ({ ...prev, isDragOver: true }));
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setFileUpload(prev => ({ ...prev, isDragOver: false }));
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setFileUpload(prev => ({ ...prev, isDragOver: false }));
    
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  }, []);

  const handleFileSelect = async (file: File) => {
    // Validate file type
    const allowedTypes = ['.xlsx', '.xls', '.pdf', '.csv'];
    const fileExtension = '.' + file.name.split('.').pop()?.toLowerCase();
    
    if (!allowedTypes.includes(fileExtension)) {
      setFileUpload(prev => ({
        ...prev,
        error: 'Unsupported file type. Please upload Excel, PDF, or CSV files.'
      }));
      return;
    }

    // Validate file size (10MB limit)
    if (file.size > 10 * 1024 * 1024) {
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

    try {
      // Parse file using Python service
      const formData = new FormData();
      formData.append('file', file);

                    const response = await axios.post(`${PARSER_API_URL}/parse`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (response.data.success) {
        const parsed = response.data.data;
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
      }
    } catch (error: any) {
      console.error('File parsing error:', error);
      setFileUpload(prev => ({
        ...prev,
        isUploading: false,
        error: error.response?.data?.detail || 'Failed to parse file. Please try again.'
      }));
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData(prev => ({ ...prev, [name]: checked }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      // Create program without authentication for now (workaround)
      const response = await axios.post(`${API_BASE_URL}/api/programs`, {
        ...formData,
        ownerId: 'cmf3371ci00013qy5l10x5say', // Using real user ID for now
        content: parsedProgram?.content || ''
      });
      
      console.log('Program created successfully:', response.data);
      alert('Program created successfully! Redirecting to dashboard...');
      router.push('/dashboard');
    } catch (error: any) {
      console.error('Failed to create program:', error);
      alert(error.response?.data?.error || 'Failed to create program. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const clearFile = () => {
    setFileUpload({
      file: null,
      isDragOver: false,
      isUploading: false,
      error: null
    });
    setParsedProgram(null);
  };

  // User check removed for now to test functionality

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Create New Program</h1>
            <p className="text-gray-600 mt-2">Build a new program to organize your goals and track your progress</p>
          </div>
          <button
            onClick={() => router.back()}
            className="flex items-center space-x-2 px-4 py-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg"
          >
            <X className="w-5 h-5" />
            <span>Cancel</span>
          </button>
        </div>
      </div>

      {/* File Upload Section */}
      <div className="bg-white rounded-lg shadow-sm border p-6 mb-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Import from File (Optional)</h2>
        <p className="text-gray-600 mb-4">
          Upload Excel, PDF, or CSV files to automatically import program data. 
          Supported formats: .xlsx, .xls, .pdf, .csv
        </p>
        
        <div
          className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
            fileUpload.isDragOver
              ? 'border-blue-500 bg-blue-50'
              : 'border-gray-300 hover:border-gray-400'
          }`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          {fileUpload.file ? (
            <div className="space-y-4">
              <div className="flex items-center justify-center space-x-3">
                {getFileIcon(fileUpload.file.name)}
                <div className="text-left">
                  <p className="font-medium text-gray-900">{fileUpload.file.name}</p>
                  <p className="text-sm text-gray-500">
                    {(fileUpload.file.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
              </div>
              
              {parsedProgram && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-left">
                  <h4 className="font-medium text-green-800 mb-2">✅ File Parsed Successfully!</h4>
                  <p className="text-sm text-green-700">
                    Type: {parsedProgram.type}
                  </p>
                  <p className="text-xs text-green-600 mt-1">
                    Form has been auto-filled with parsed data
                  </p>
                </div>
              )}
              
              <button
                onClick={clearFile}
                className="text-red-600 hover:text-red-700 text-sm font-medium"
              >
                Remove File
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <Upload className="w-12 h-12 text-gray-400 mx-auto" />
              <div>
                <p className="text-lg font-medium text-gray-900">
                  {fileUpload.isDragOver ? 'Drop your file here' : 'Drag and drop your file here'}
                </p>
                <p className="text-gray-500">or</p>
                <label className="cursor-pointer">
                  <input
                    type="file"
                    className="hidden"
                    accept=".xlsx,.xls,.pdf,.csv"
                    onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])}
                  />
                  <span className="text-blue-600 hover:text-blue-700 font-medium">
                    Browse files
                  </span>
                </label>
              </div>
            </div>
          )}
          
          {fileUpload.isUploading && (
            <div className="mt-4">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="text-sm text-gray-600 mt-2">Parsing file...</p>
            </div>
          )}
          
          {fileUpload.error && (
            <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="text-sm text-red-700">{fileUpload.error}</p>
            </div>
          )}
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white rounded-lg shadow-sm border p-6">
          {/* Basic Information */}
          <div className="space-y-6">
            <div>
              <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-2">
                Program Title *
              </label>
              <input
                type="text"
                id="title"
                name="title"
                required
                value={formData.title}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Enter program title..."
              />
            </div>

                                <div>
                      <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
                        Description
                      </label>
                      <textarea
                        id="description"
                        name="description"
                        rows={3}
                        value={formData.description}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Brief overview of your program..."
                      />
                    </div>

                    <div>
                      <label htmlFor="content" className="block text-sm font-medium text-gray-700 mb-2">
                        Program Content *
                      </label>
                      <textarea
                        id="content"
                        name="content"
                        rows={8}
                        value={formData.content}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Enter the actual program: exercises, series, reps, instructions, etc..."
                        required
                      />
                      <p className="text-sm text-gray-500 mt-1">
                        The actual program content: exercises, series, reps, instructions, etc.
                      </p>
                    </div>

            <div>
              <label htmlFor="type" className="block text-sm font-medium text-gray-700 mb-2">
                Program Type
              </label>
              <select
                id="type"
                name="type"
                value={formData.type}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                {programTypes.map(type => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="planId" className="block text-sm font-medium text-gray-700 mb-2">
                <FolderOpen className="w-4 h-4 inline mr-1" />
                Plan (Optional)
              </label>
              <select
                id="planId"
                name="planId"
                value={formData.planId}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">No plan</option>
                {plans.map(plan => (
                  <option key={plan.id} value={plan.id}>
                    {plan.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="tags" className="block text-sm font-medium text-gray-700 mb-2">
                Tags
              </label>
              <div className="flex space-x-2 mb-3">
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Add a tag..."
                />
                <button
                  type="button"
                  onClick={addTag}
                  className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
                >
                  Add
                </button>
              </div>
              {formData.tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {formData.tags.map(tag => (
                    <span
                      key={tag}
                      className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-blue-100 text-blue-800"
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() => removeTag(tag)}
                        className="ml-2 text-blue-600 hover:text-blue-800"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center">
              <input
                type="checkbox"
                id="isPublic"
                name="isPublic"
                checked={formData.isPublic}
                onChange={handleInputChange}
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              />
              <label htmlFor="isPublic" className="ml-2 block text-sm text-gray-700">
                Make this program public (visible to other users)
              </label>
            </div>
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex justify-end space-x-4">
          <button
            type="button"
            onClick={() => router.back()}
            className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading || !formData.title.trim()}
            className="flex items-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                <span>Creating...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Create Program</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
