'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Search, Heart, Eye, Calendar, User, Filter } from 'lucide-react'
import axios from 'axios'
import { useAuth } from '@/contexts/AuthContext'
import { Program } from '@/types'

export default function SearchPage() {
  const { user, token } = useAuth()
  const [programs, setPrograms] = useState<Program[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterPublic, setFilterPublic] = useState<boolean | null>(null)
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'likes' | 'title'>('newest')

  useEffect(() => {
    fetchPrograms()
  }, [searchTerm, filterPublic, sortBy])

  const fetchPrograms = async () => {
    try {
      setLoading(true)
      let url = 'http://192.168.1.157:3001/api/programs?'
      
      // For search, we want public programs only
      if (searchTerm) {
        url += `query=${encodeURIComponent(searchTerm)}&`
      }
      
      // Always filter for public programs in search
      url += `isPublic=true&`
      
      if (filterPublic !== null) {
        url += `isPublic=${filterPublic}&`
      }

      const response = await axios.get(url, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
      let filteredPrograms = response.data

      // Additional client-side filtering for tags and program type
      if (searchTerm) {
        const searchLower = searchTerm.toLowerCase()
        filteredPrograms = filteredPrograms.filter((program: Program) => {
          // Check title and description (already handled by backend)
          const matchesTitle = program.title.toLowerCase().includes(searchLower)
          const matchesDescription = program.description?.toLowerCase().includes(searchLower) || false
          
          // Check program type
          const matchesType = program.type.toLowerCase().includes(searchLower)
          
          // Check tags
          const matchesTags = program.tags.some(tag => 
            tag.toLowerCase().includes(searchLower)
          )
          
          return matchesTitle || matchesDescription || matchesType || matchesTags
        })
      }

      // Sort programs
      switch (sortBy) {
        case 'newest':
          filteredPrograms.sort((a: Program, b: Program) => 
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          )
          break
        case 'oldest':
          filteredPrograms.sort((a: Program, b: Program) => 
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
          )
          break
        case 'likes':
          filteredPrograms.sort((a: Program, b: Program) => b.likes - a.likes)
          break
        case 'title':
          filteredPrograms.sort((a: Program, b: Program) => a.title.localeCompare(b.title))
          break
      }

      setPrograms(filteredPrograms)
    } catch (error) {
      console.error('Failed to fetch programs:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    fetchPrograms()
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Discover Programs</h1>
        <p className="text-gray-600">Find and explore programs created by the community</p>
      </div>

      {/* Search and Filters */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <form onSubmit={handleSearch} className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search programs by title, description, type, or tags..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </form>

        <div className="flex flex-wrap gap-4 items-center">
          <div className="flex items-center space-x-2">
            <Filter className="w-4 h-4 text-gray-500" />
            <span className="text-sm font-medium text-gray-700">Filters:</span>
          </div>
          
          <div className="flex items-center space-x-2">
            <label className="text-sm text-gray-600">Visibility:</label>
            <select
              value={filterPublic === null ? '' : filterPublic.toString()}
              onChange={(e) => setFilterPublic(e.target.value === '' ? null : e.target.value === 'true')}
              className="text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="">All</option>
              <option value="true">Public Only</option>
              <option value="false">Private Only</option>
            </select>
          </div>

          <div className="flex items-center space-x-2">
            <label className="text-sm text-gray-600">Sort by:</label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="likes">Most Like</option>
              <option value="title">Alphabetical</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results */}
      <div className="bg-white rounded-lg shadow-sm border">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">
            {loading ? 'Loading...' : `${programs.length} programs found`}
          </h2>
        </div>

        <div className="p-6">
          {loading ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="border rounded-lg p-4 animate-pulse">
                  <div className="h-4 bg-gray-200 rounded mb-2"></div>
                  <div className="h-3 bg-gray-200 rounded mb-4"></div>
                  <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                </div>
              ))}
            </div>
          ) : programs.length === 0 ? (
            <div className="text-center py-12">
              <Search className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No programs found</h3>
              <p className="text-gray-600">
                {searchTerm || filterPublic !== null 
                  ? 'Try adjusting your search terms or filters'
                  : 'Be the first to create a program!'
                }
              </p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {programs.map((program) => (
                <div key={program.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between mb-3">
                    <h3 className="text-lg font-semibold text-gray-900 line-clamp-2 flex-1">
                      {program.title}
                    </h3>
                    <div className="flex items-center space-x-1 text-sm text-gray-500 ml-2">
                      <Heart className="w-4 h-4 fill-red-500 text-red-500" />
                      <span>{program.likes}</span>
                    </div>
                  </div>
                  
                  {/* Program Type and Tags */}
                  <div className="flex flex-wrap gap-2 mb-3">
                    {program.type !== 'general' && (
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                        {program.type}
                      </span>
                    )}
                    {program.tags.map((tag, index) => (
                      <span key={index} className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                        {tag}
                      </span>
                    ))}
                  </div>
                  
                  <p className="text-gray-600 text-sm mb-4 line-clamp-3">
                    {program.description}
                  </p>
                  
                  <div className="space-y-2 mb-4">
                    <div className="flex items-center space-x-2 text-sm text-gray-500">
                      <User className="w-4 h-4" />
                      <span>{program.owner.name}</span>
                    </div>
                    
                    {program.plan && (
                      <div className="flex items-center space-x-2 text-sm text-gray-500">
                        <span>📁</span>
                        <span>{program.plan.title}</span>
                      </div>
                    )}
                    
                    <div className="flex items-center space-x-2 text-sm text-gray-500">
                      <Calendar className="w-4 h-4" />
                      <span>{new Date(program.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      {program.isPublic ? (
                        <span className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded-full">Public</span>
                      ) : (
                        <span className="bg-gray-100 text-gray-800 text-xs px-2 py-1 rounded-full">Private</span>
                      )}
                    </div>
                    
                    <Link
                      href={`/programs/${program.id}`}
                      className="text-blue-600 hover:text-blue-700 font-medium text-sm flex items-center space-x-1"
                    >
                      <Eye className="w-4 h-4" />
                      <span>View</span>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
