'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { 
  Plus, 
  Search, 
  FolderOpen, 
  Trash2, 
  Heart, 
  CheckCircle, 
  Calendar,
  Edit,
  Eye,
  Clock
} from 'lucide-react';
import axios from 'axios';
import { API_BASE_URL } from '@/config';
import { Program, Log, Plan } from '@/types';

export default function MyProgramsPage() {
  const { user, token, loading: authLoading } = useAuth();
  const router = useRouter();
  const [programs, setPrograms] = useState<Program[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!user || !token) return;
    
    try {
      setLoading(true);
      const [programsResponse, plansResponse] = await Promise.all([
        axios.get(`${API_BASE_URL}/api/programs?ownerId=me`, {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        axios.get(`${API_BASE_URL}/api/plans`, {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ]);
      
      setPrograms(programsResponse.data);
      setPlans(plansResponse.data);
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  }, [user, token]);

  useEffect(() => {
    if (authLoading) return; // Wait for auth to finish loading
    
    if (!user) {
      router.push('/login');
      return;
    }
    fetchData();
  }, [user, authLoading, router, fetchData]);

  const handleDeleteProgram = async (programId: string) => {
    if (!user || !token) return;
    
    try {
      await axios.delete(`${API_BASE_URL}/api/programs/${programId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      setPrograms(programs.filter(p => p.id !== programId));
      setShowDeleteConfirm(null);
    } catch (error) {
      console.error('Failed to delete program:', error);
    }
  };

  const handleDeleteLog = async (logId: string) => {
    if (!user || !token) return;
    
    try {
      await axios.delete(`${API_BASE_URL}/api/logs/${logId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      // Refresh data to update the UI
      await fetchData();
      setShowDeleteConfirm(null);
    } catch (error) {
      console.error('Failed to delete log:', error);
    }
  };

  const filteredPrograms = programs.filter(program => {
    const matchesSearch = program.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         program.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesPlan = selectedPlan ? program.planId === selectedPlan : true;
    return matchesSearch && matchesPlan;
  });

  const getProgramStatus = (program: Program) => {
    if (!program.logs || !Array.isArray(program.logs)) return null;
    
    const userLogs = program.logs.filter(log => log.userId === user?.id);
    const completedLogs = userLogs.filter(log => log.completed);
    
    if (completedLogs.length === 0) return null;
    if (completedLogs.length === userLogs.length) return 'completed';
    return 'partial';
  };

  const getProgramLikes = (program: Program) => {
    return program.likes || 0;
  };

  if (loading || authLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading your programs...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">My Programs</h1>
          <p className="text-gray-600">Manage your programs and track your progress</p>
        </div>

        {/* Actions */}
        <div className="mb-6 flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search your programs..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
          
          <div className="flex gap-2">
            <select
              value={selectedPlan || ''}
              onChange={(e) => setSelectedPlan(e.target.value || null)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">All Plans</option>
              {plans.map(plan => (
                <option key={plan.id} value={plan.id}>
                  {plan.title}
                </option>
              ))}
            </select>
            
            <button
              onClick={() => router.push('/programs/new')}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center space-x-2"
            >
              <Plus className="w-4 h-4" />
              <span>New Program</span>
            </button>
          </div>
        </div>

        {/* Plans Section */}
        {plans.length > 0 && (
          <div className="mb-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Plans</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {plans.map((plan) => (
                <div 
                  key={plan.id} 
                  onClick={() => router.push(`/plans/${plan.id}`)}
                  className="bg-white rounded-lg p-4 shadow-sm border hover:shadow-md transition-shadow cursor-pointer"
                >
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-medium text-gray-900 line-clamp-1">{plan.title}</h3>
                    <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                      {plan.programs.length} programs
                    </span>
                  </div>
                  {plan.description && (
                    <p className="text-sm text-gray-600 line-clamp-2 mb-3">{plan.description}</p>
                  )}
                  <div className="text-xs text-gray-500">
                    Updated {new Date(plan.updatedAt).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Programs Grid */}
        {filteredPrograms.length === 0 ? (
          <div className="text-center py-12">
            <FolderOpen className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No programs found</h3>
            <p className="text-gray-600 mb-4">
              {searchQuery || selectedPlan 
                ? 'Try adjusting your search or plan filter'
                : 'Create your first program to get started'
              }
            </p>
            {!searchQuery && !selectedPlan && (
              <button
                onClick={() => router.push('/programs/new')}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Create Program
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredPrograms.map((program) => {
              const status = getProgramStatus(program);
              const likes = getProgramLikes(program);
              const isOwner = program.ownerId === user?.id;
              
              return (
                <div key={program.id} className="bg-white rounded-lg shadow-sm border hover:shadow-md transition-shadow">
                  <div className="p-6">
                    {/* Header */}
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold text-gray-900 mb-1 line-clamp-2">
                          {program.title}
                        </h3>
                        {program.plan && (
                          <div className="flex items-center space-x-1 text-sm text-gray-500 mb-2">
                            <FolderOpen className="w-3 h-3" />
                            <span>{program.plan.title}</span>
                          </div>
                        )}
                      </div>
                      
                      {/* Status and Actions */}
                      <div className="flex items-center space-x-2">
                        {status && (
                          <div className={`flex items-center space-x-1 px-2 py-1 rounded-full text-xs ${
                            status === 'completed' 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-yellow-100 text-yellow-800'
                          }`}>
                            <CheckCircle className="w-3 h-3" />
                            <span>{status === 'completed' ? 'Complete' : 'Partial'}</span>
                          </div>
                        )}
                        
                        {likes > 0 && (
                          <div className="flex items-center space-x-1 text-gray-500">
                            <Heart className="w-4 h-4" />
                            <span className="text-sm">{likes}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Description */}
                    {program.description && (
                      <p className="text-gray-600 text-sm mb-4 line-clamp-3">
                        {program.description}
                      </p>
                    )}

                    {/* Tags */}
                    {program.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 mb-4">
                        {program.tags.slice(0, 3).map((tag, index) => (
                          <span key={index} className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded-full">
                            {tag}
                          </span>
                        ))}
                        {program.tags.length > 3 && (
                          <span className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded-full">
                            +{program.tags.length - 3}
                          </span>
                        )}
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex items-center justify-between">
                      <div className="flex space-x-2">
                        <button
                          onClick={() => router.push(`/programs/${program.id}`)}
                          className="flex items-center space-x-1 px-3 py-1 text-sm text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded"
                        >
                          <Eye className="w-4 h-4" />
                          <span>View</span>
                        </button>
                        
                        {isOwner && (
                          <button
                            onClick={() => router.push(`/programs/${program.id}/edit`)}
                            className="flex items-center space-x-1 px-3 py-1 text-sm text-gray-600 hover:text-gray-700 hover:bg-gray-50 rounded"
                          >
                            <Edit className="w-4 h-4" />
                            <span>Edit</span>
                          </button>
                        )}
                      </div>
                      
                      {/* Delete Button */}
                      <button
                        onClick={() => setShowDeleteConfirm(program.id)}
                        className="p-1 text-red-600 hover:text-red-700 hover:bg-red-50 rounded"
                        title={isOwner ? 'Delete Program' : 'Remove from My Programs'}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {showDeleteConfirm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Confirm Delete</h3>
              <p className="text-gray-600 mb-6">
                {programs.find(p => p.id === showDeleteConfirm)?.ownerId === user?.id
                  ? 'Are you sure you want to delete this program? This action cannot be undone.'
                  : 'Are you sure you want to remove this program from your list?'
                }
              </p>
              <div className="flex space-x-3">
                <button
                  onClick={() => setShowDeleteConfirm(null)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    const program = programs.find(p => p.id === showDeleteConfirm);
                    if (program?.ownerId === user?.id) {
                      handleDeleteProgram(showDeleteConfirm);
                    } else {
                      // Find the log to delete
                      const log = program?.logs?.find(l => l.userId === user?.id);
                      if (log) {
                        handleDeleteLog(log.id);
                      }
                    }
                  }}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
