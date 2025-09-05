import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface DatePickerModalProps {
  isVisible: boolean;
  onClose: () => void;
  onSchedule: (date: Date, title: string) => void;
  programTitle: string;
}

export default function DatePickerModal({ 
  isVisible, 
  onClose, 
  onSchedule, 
  programTitle 
}: DatePickerModalProps) {
  const [selectedDate, setSelectedDate] = useState('');
  const [sessionTitle, setSessionTitle] = useState('');

  const handleSubmit = () => {
    if (!selectedDate || !sessionTitle.trim()) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    const dateTime = new Date(selectedDate);
    onSchedule(dateTime, sessionTitle.trim());
    onClose();
    
    // Reset form
    setSelectedDate('');
    setSessionTitle('');
  };

  const handleClose = () => {
    setSelectedDate('');
    setSessionTitle('');
    onClose();
  };

  return (
    <Modal
      visible={isVisible}
      animationType="slide"
      transparent={true}
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modal}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Schedule Session</Text>
            <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color="#6b7280" />
            </TouchableOpacity>
          </View>

          {/* Form */}
          <View style={styles.form}>
            {/* Program Title */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Program</Text>
              <View style={styles.programTitleContainer}>
                <Text style={styles.programTitle}>{programTitle}</Text>
              </View>
            </View>

            {/* Session Title */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Session Title *</Text>
              <TextInput
                style={styles.input}
                value={sessionTitle}
                onChangeText={setSessionTitle}
                placeholder="e.g., Morning Workout, Cardio Session"
                placeholderTextColor="#9ca3af"
              />
            </View>

            {/* Date */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Date *</Text>
              <View style={styles.dateContainer}>
                <Ionicons name="calendar" size={20} color="#6b7280" style={styles.dateIcon} />
                <TextInput
                  style={styles.dateInput}
                  value={selectedDate}
                  onChangeText={setSelectedDate}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor="#9ca3af"
                />
              </View>
              <Text style={styles.helpText}>Enter date in YYYY-MM-DD format</Text>
            </View>

            {/* Actions */}
            <View style={styles.actions}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={handleClose}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={styles.scheduleButton}
                onPress={handleSubmit}
              >
                <Text style={styles.scheduleButtonText}>Schedule Session</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modal: {
    backgroundColor: 'white',
    borderRadius: 12,
    width: '90%',
    maxWidth: 400,
    maxHeight: '80%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
  },
  closeButton: {
    padding: 4,
  },
  form: {
    padding: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  programTitleContainer: {
    backgroundColor: '#f9fafb',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#d1d5db',
  },
  programTitle: {
    fontSize: 16,
    color: '#111827',
  },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#111827',
  },
  dateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 12,
  },
  dateIcon: {
    marginRight: 8,
  },
  dateInput: {
    flex: 1,
    padding: 12,
    fontSize: 16,
    color: '#111827',
  },
  helpText: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 4,
    fontStyle: 'italic',
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  cancelButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#374151',
  },
  scheduleButton: {
    flex: 1,
    backgroundColor: '#10b981',
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
  },
  scheduleButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: 'white',
  },
});
