import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useStore } from '../lib/store';
import { Feather } from '@expo/vector-icons';

export default function CompanyProfile() {
  const router = useRouter();
  const { currentCompany, updateCompany } = useStore();
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: currentCompany?.name || '',
    contact_email: currentCompany?.contact_email || '',
    contact_phone: currentCompany?.contact_phone || '',
    address: currentCompany?.address || '',
    registration_number: currentCompany?.registration_number || '',
  });

  const handleSubmit = async () => {
    if (!formData.name || !formData.contact_email) {
      alert('Company name and contact email are required');
      return;
    }

    try {
      setIsLoading(true);
      await updateCompany(formData);
      setIsEditing(false);
    } catch (error) {
      alert('Error updating company: ' + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  if (!currentCompany) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#6366F1" />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView style={styles.scrollView}>
        <View style={styles.content}>
          <View style={styles.header}>
            <Text style={styles.title}>Company Profile</Text>
            <TouchableOpacity
              style={styles.editButton}
              onPress={() => {
                if (isEditing) {
                  handleSubmit();
                } else {
                  setIsEditing(true);
                }
              }}
              disabled={isLoading}
            >
              {isEditing ? (
                <Feather name="save" size={24} color="#6366F1" />
              ) : (
                <Feather name="edit-2" size={24} color="#6366F1" />
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.form}>
            <View style={styles.formGroup}>
              <Text style={styles.label}>Company Name</Text>
              {isEditing ? (
                <TextInput
                  style={styles.input}
                  value={formData.name}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, name: text }))}
                  placeholder="Enter company name"
                />
              ) : (
                <Text style={styles.value}>{currentCompany.name}</Text>
              )}
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Contact Email</Text>
              {isEditing ? (
                <TextInput
                  style={styles.input}
                  value={formData.contact_email}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, contact_email: text }))}
                  placeholder="Enter contact email"
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              ) : (
                <Text style={styles.value}>{currentCompany.contact_email}</Text>
              )}
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Contact Phone</Text>
              {isEditing ? (
                <TextInput
                  style={styles.input}
                  value={formData.contact_phone}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, contact_phone: text }))}
                  placeholder="Enter contact phone"
                  keyboardType="phone-pad"
                />
              ) : (
                <Text style={styles.value}>{currentCompany.contact_phone || 'Not provided'}</Text>
              )}
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Address</Text>
              {isEditing ? (
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={formData.address}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, address: text }))}
                  placeholder="Enter company address"
                  multiline
                  numberOfLines={4}
                />
              ) : (
                <Text style={styles.value}>{currentCompany.address || 'Not provided'}</Text>
              )}
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Registration Number</Text>
              {isEditing ? (
                <TextInput
                  style={styles.input}
                  value={formData.registration_number}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, registration_number: text }))}
                  placeholder="Enter registration number"
                />
              ) : (
                <Text style={styles.value}>{currentCompany.registration_number || 'Not provided'}</Text>
              )}
            </View>

            {isEditing && (
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => {
                  setIsEditing(false);
                  setFormData({
                    name: currentCompany.name,
                    contact_email: currentCompany.contact_email,
                    contact_phone: currentCompany.contact_phone || '',
                    address: currentCompany.address || '',
                    registration_number: currentCompany.registration_number || '',
                  });
                }}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: '600',
    color: '#111827',
  },
  editButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EEF2FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  form: {
    gap: 20,
  },
  formGroup: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#94A3B8',
  },
  value: {
    fontSize: 16,
    color: '#111827',
    paddingVertical: 12,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#111827',
    backgroundColor: '#fff',
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  cancelButton: {
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
  },
  cancelButtonText: {
    color: '#94A3B8',
    fontSize: 16,
    fontWeight: '600',
  },
}); 

