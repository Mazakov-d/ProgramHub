'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { API_BASE_URL } from '@/config';
import axios from 'axios';
import { 
  ArrowLeft, 
  Heart, 
  Calendar, 
  Clock, 
  User, 
  Globe, 
  Lock,
  Tag,
  Plus,
  CheckCircle,
  Edit
} from 'lucide-react';
import DatePickerModal from '@/components/DatePickerModal';
import { Program, Log } from '@/types';

export default function ProgramDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { user, token } = useAuth();
  
  const [program, setProgram] = useState<Program | null>(null);
  const [logs, setLogs] = useState<Log[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const [notes, setNotes] = useState('');
  const [editingNotes, setEditingNotes] = useState(false);

  useEffect(() => {
    if (id && user && token) {
      fetchProgram();
      fetchLogs();
    }
  }, [id, user, token]);

  const fetchProgram = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/programs/${id}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      setProgram(response.data);
      setIsLiked(response.data.userLikes?.length > 0);
    } catch (error) {
      console.error('Failed to fetch program:', error);
    }
  };

  const fetchLogs = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/logs/by-program/${id}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      setLogs(response.data);
    } catch (error) {
      console.error('Failed to fetch logs:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLike = async () => {
    if (!user || !token) return;
    
    try {
      const response = await axios.post(`${API_BASE_URL}/api/programs/${id}/like`, {}, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      setIsLiked(response.data.isLiked);
      setProgram(prev => prev ? { ...prev, likes: response.data.likes } : null);
    } catch (error) {
      console.error('Failed to like program:', error);
    }
  };

  const handleScheduleProgram = async (date: Date) => {
    if (!user || !token) return;
    
    try {
      await axios.post(`${API_BASE_URL}/api/logs`, {
        programId: id,
        scheduledFor: date.toISOString(),
        notes: notes
      }, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      setShowDatePicker(false);
      setNotes('');
      await fetchLogs();
      alert('Program scheduled successfully!');
    } catch (error) {
      console.error('Failed to schedule program:', error);
      alert('Failed to schedule program. Please try again.');
    }
  };

  const handleCompleteLog = async (logId: string) => {
    if (!user || !token) return;
    
    try {
      await axios.patch(`${API_BASE_URL}/api/logs/${logId}/complete`, {}, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      await fetchLogs();
    } catch (error) {
      console.error('Failed to complete log:', error);
    }
  };

  const handleUpdateNotes = async (logId: string, newNotes: string) => {
    if (!user || !token) return;
    
    try {
      await axios.patch(`${API_BASE_URL}/api/logs/${logId}`, {
        notes: newNotes
      }, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      await fetchLogs();
      setEditingNotes(false);
    } catch (error) {
      console.error('Failed to update notes:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading program...</p>
        </div>
      </div>
    );
  }

  if (!program) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Program not found</h2>
          <button
            onClick={() => router.back()}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const isOwner = user?.id === program.ownerId;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => router.back()}
                className="p-2 rounded-lg hover:bg-gray-100"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <h1 className="text-xl font-semibold text-gray-900">{program.title}</h1>
            </div>
            
            <div className="flex items-center space-x-2">
              <button
                onClick={handleLike}
                className={`p-2 rounded-lg transition-colors ${
                  isLiked 
                    ? 'text-red-500 bg-red-50 hover:bg-red-100' 
                    : 'text-gray-400 hover:text-red-500 hover:bg-red-50'
                }`}
              >
                <Heart className={`w-5 h-5 ${isLiked ? 'fill-current' : ''}`} />
              </button>
              <span className="text-sm text-gray-500">{program.likes}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Program Info */}
            <div className="bg-white rounded-lg p-6 shadow-sm border">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">{program.title}</h2>
                  <div className="flex items-center space-x-4 text-sm text-gray-500">
                    <div className="flex items-center space-x-1">
                      <User className="w-4 h-4" />
                      <span>{program.owner.name}</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      {program.isPublic ? (
                        <>
                          <Globe className="w-4 h-4" />
                          <span>Public</span>
                        </>
                      ) : (
                        <>
                          <Lock className="w-4 h-4" />
                          <span>Private</span>
                        </>
                      )}
                    </div>
                    <div className="flex items-center space-x-1">
                      <Tag className="w-4 h-4" />
                      <span>{program.type}</span>
                    </div>
                  </div>
                </div>
              </div>

              {program.description && (
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Description</h3>
                  <p className="text-gray-700 whitespace-pre-wrap">{program.description}</p>
                </div>
              )}

              {program.content && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Content</h3>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <pre className="text-gray-700 whitespace-pre-wrap font-sans">{program.content}</pre>
                  </div>
                </div>
              )}
            </div>

            {/* Your Activities */}
            <div className="bg-white rounded-lg p-6 shadow-sm border">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-gray-900">Your Activities</h2>
                <button
                  onClick={() => setShowDatePicker(true)}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center space-x-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>Schedule Program</span>
                </button>
              </div>

              {logs.length === 0 ? (
                <div className="text-center py-8">
                  <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                  <p className="text-gray-500 mb-2">No activities yet</p>
                  <p className="text-sm text-gray-400">Schedule this program to start tracking your progress</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {logs.map((log) => (
                    <div key={log.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-2">
                            <h3 className="font-medium text-gray-900">{program.title}</h3>
                            {log.completed && (
                              <span className="flex items-center text-green-600 text-sm">
                                <CheckCircle className="w-4 h-4 mr-1" />
                                Completed
                              </span>
                            )}
                          </div>
                          
                          {log.scheduledFor && (
                            <p className="text-sm text-gray-600 mb-2">
                              Scheduled for: {new Date(log.scheduledFor).toLocaleDateString()}
                            </p>
                          )}
                          
                          {log.completedAt && (
                            <p className="text-sm text-gray-600 mb-2">
                              Completed on: {new Date(log.completedAt).toLocaleDateString()}
                            </p>
                          )}
                          
                          {log.notes && (
                            <p className="text-sm text-gray-700 bg-gray-50 rounded p-2 mb-2">
                              {log.notes}
                            </p>
                          )}
                        </div>
                        
                        <div className="flex items-center space-x-2">
                          {!log.completed && (
                            <button
                              onClick={() => handleCompleteLog(log.id)}
                              className="px-3 py-1 bg-green-600 text-white text-sm rounded hover:bg-green-700"
                            >
                              Mark Complete
                            </button>
                          )}
                          
                          <button
                            onClick={() => {
                              const newNotes = prompt('Enter notes:', log.notes || '');
                              if (newNotes !== null) {
                                handleUpdateNotes(log.id, newNotes);
                              }
                            }}
                            className="p-1 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Program Stats */}
            <div className="bg-white rounded-lg p-6 shadow-sm border">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Program Stats</h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">Likes</span>
                  <span className="font-medium">{program.likes}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Your Activities</span>
                  <span className="font-medium">{logs.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Completed</span>
                  <span className="font-medium">{logs.filter(log => log.completed).length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Created</span>
                  <span className="font-medium">{new Date(program.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="bg-white rounded-lg p-6 shadow-sm border">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Actions</h3>
              <div className="space-y-3">
                <button
                  onClick={() => setShowDatePicker(true)}
                  className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center justify-center space-x-2"
                >
                  <Calendar className="w-4 h-4" />
                  <span>Schedule Program</span>
                </button>
                
                <button
                  onClick={handleLike}
                  className={`w-full px-4 py-2 rounded-lg flex items-center justify-center space-x-2 ${
                    isLiked 
                      ? 'bg-red-50 text-red-600 border border-red-200' 
                      : 'bg-gray-50 text-gray-600 border border-gray-200 hover:bg-red-50 hover:text-red-600 hover:border-red-200'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
                  <span>{isLiked ? 'Liked' : 'Like'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Date Picker Modal */}
      {showDatePicker && (
        <DatePickerModal
          isOpen={showDatePicker}
          onClose={() => setShowDatePicker(false)}
          onSchedule={handleScheduleProgram}
          programTitle={program.title}
        />
      )}
    </div>
  );
}