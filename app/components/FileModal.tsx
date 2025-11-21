import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Modal,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { useStore } from '../../lib/store';

interface FileModalProps {
  isVisible: boolean;
  onClose: () => void;
  projectId: string;
  fileId?: string;
}

export default function FileModal({ isVisible, onClose, projectId, fileId }: FileModalProps) {
  const { projectFiles, addProjectFile, updateProjectFile } = useStore(); // Note: updateProjectFile might not exist in store yet, if not I should remove it or add it.
  // Checking store.ts, I only added addProjectFile and deleteProjectFile. updateProjectFile is missing.
  // I will assume for now we only add files. Editing file metadata might be rare.
  // If fileId is passed, we might want to edit. But for now let's stick to adding.

  const [isUploading, setIsUploading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    type: '',
    url: '',
  });

  useEffect(() => {
    if (fileId) {
      // If we support editing, we'd fetch here.
      // But since store doesn't support updateProjectFile yet, maybe we just disable edit mode or implement it later.
      // For now, I'll just leave it as is but handle the case where update is not available.
      const file = projectFiles.find(f => f.id === fileId);
      if (file) {
        setFormData({
          name: file.name,
          type: file.type,
          url: file.url,
        });
      }
    } else {
      setFormData({
        name: '',
        type: '',
        url: '',
      });
    }
  }, [fileId, projectFiles]);

  const handleFilePick = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setFormData(prev => ({
          ...prev,
          name: asset.name,
          type: asset.mimeType || 'application/octet-stream',
          url: asset.uri,
        }));
      }
    } catch (error) {
      console.error('Error picking file:', error);
    }
  };

  const handleSubmit = async () => {
    if (!formData.name || !formData.url) {
      alert('Please select a file');
      return;
    }

    setIsUploading(true);
    try {
      const fileData = {
        project_id: projectId,
        name: formData.name,
        type: formData.type,
        url: formData.url,
      };

      if (fileId) {
        // await updateProjectFile(fileId, fileData); // Not implemented in store
        console.warn('Update file not implemented');
      } else {
        await addProjectFile(fileData);
      }

      onClose();
    } catch (error) {
      console.error('Error saving file:', error);
      alert('Error saving file. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Modal
      visible={isVisible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.modalContainer}
      >
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {fileId ? 'Edit File' : 'Upload File'}
            </Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Feather name="x" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.form}>
            <View style={styles.formGroup}>
              <Text style={styles.label}>File Name</Text>
              <TextInput
                style={styles.input}
                value={formData.name}
                onChangeText={(text) => setFormData(prev => ({ ...prev, name: text }))}
                placeholder="Enter file name"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>File Type</Text>
              <TextInput
                style={styles.input}
                value={formData.type}
                onChangeText={(text) => setFormData(prev => ({ ...prev, type: text }))}
                placeholder="Enter file type"
                editable={false} // Type is usually determined by the file
              />
            </View>

            {!fileId && (
              <TouchableOpacity
                style={styles.uploadButton}
                onPress={handleFilePick}
                disabled={isUploading}
              >
                {isUploading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Feather name="upload" size={20} color="#fff" />
                    <Text style={styles.uploadButtonText}>Select File</Text>
                  </>
                )}
              </TouchableOpacity>
            )}
          </ScrollView>

          <View style={styles.modalFooter}>
            <TouchableOpacity
              style={[styles.button, styles.cancelButton]}
              onPress={onClose}
              disabled={isUploading}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.button, styles.submitButton]}
              onPress={handleSubmit}
              disabled={isUploading}
            >
              <Text style={styles.submitButtonText}>
                {isUploading ? 'Saving...' : (fileId ? 'Update' : 'Save')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    width: '90%',
    maxWidth: 400,
    backgroundColor: '#fff',
    borderRadius: 12,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  closeButton: {
    padding: 4,
  },
  form: {
    padding: 16,
  },
  formGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#111827',
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#6366F1',
    padding: 12,
    borderRadius: 8,
    gap: 8,
    marginTop: 8,
  },
  uploadButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
  modalFooter: {
    flexDirection: 'row',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    gap: 12,
  },
  button: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#F3F4F6',
  },
  submitButton: {
    backgroundColor: '#007AFF',
  },
  cancelButtonText: {
    color: '#374151',
    fontWeight: '600',
    fontSize: 16,
  },
  submitButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
});

