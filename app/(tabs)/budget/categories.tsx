import { darkColors, lightColors } from '@/constants/colors';
import { useBudget } from '@/contexts/BudgetContext';
import { useTransactions } from '@/contexts/TransactionContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';

import ThemedAlert from '@/components/ThemedAlert';
import { useRouter } from 'expo-router';

export default function BudgetCategories() {
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = scheme === 'dark' ? darkColors : lightColors;
  const { categories, addCategory, updateCategory, deleteCategory, syncCategorySpent } = useBudget();
  const { transactions } = useTransactions();

  // Sync category spent amounts when transactions change
  useEffect(() => {
    syncCategorySpent(transactions);
  }, [transactions, syncCategorySpent]);

  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    limit: '',
    color: '#4CAF50', // Default green color
    icon: 'pricetag',
  });

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: field === 'limit' ? value.replace(/[^0-9.]/g, '') : value
    }));
  };

  const handleSubmit = () => {
    if (!formData.name || !formData.limit) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    const categoryData = {
      name: formData.name,
      limit: parseFloat(formData.limit),
      color: formData.color,
      icon: formData.icon,
    };

    if (editingCategory) {
      updateCategory(editingCategory, categoryData);
    } else {
      addCategory(categoryData);
    }

    resetForm();
    setIsModalVisible(false);
  };

  /* State for ThemedAlert */
  const [alertConfig, setAlertConfig] = useState<{
    visible: boolean;
    title: string;
    message?: string;
    buttons?: any[];
  }>({ visible: false, title: '' });

  const hideAlert = () => setAlertConfig(prev => ({ ...prev, visible: false }));

  const handleEdit = (category: any) => {
    setEditingCategory(category.id);
    setFormData({
      name: category.name,
      limit: category.limit.toString(),
      color: category.color,
      icon: category.icon,
    });
    setIsModalVisible(true);
  };

  const handleDelete = (id: string) => {
    setAlertConfig({
      visible: true,
      title: 'Delete Category',
      message: 'Are you sure you want to delete this category?',
      buttons: [
        { text: 'Cancel', style: 'cancel', onPress: hideAlert },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            deleteCategory(id);
            if (editingCategory === id) {
              resetForm();
              setIsModalVisible(false);
            }
            hideAlert();
          }
        },
      ]
    });
  };

  const resetForm = () => {
    setFormData({
      name: '',
      limit: '',
      color: '#4CAF50',
      icon: 'pricetag',
    });
    setEditingCategory(null);
  };

  // Color options for category
  const colorOptions = [
    '#4CAF50', // Green
    '#2196F3', // Blue
    '#F44336', // Red
    '#FFC107', // Amber
    '#9C27B0', // Purple
    '#00BCD4', // Cyan
    '#FF9800', // Orange
    '#795548', // Brown
  ];

  // Icon options for category
  const iconOptions = [
    'pricetag', 'cart', 'fast-food', 'home', 'car', 'airplane', 'game-controller', 'basket',
    'medical', 'book', 'shirt', 'wine', 'fitness', 'cut', 'bus', 'card', 'gift', 'cafe'
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={{ marginBottom: 12, width: 40 }}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.text }]}>Budget Categories</Text>
        <Text style={[styles.subtitle, { color: colors.text + '80' }]}>
          {categories.length} categories
        </Text>
      </View>

      <ScrollView style={styles.categoriesList}>
        {categories.map((category) => (
          <View
            key={category.id}
            style={[styles.categoryCard, {
              backgroundColor: colors.card,
              borderLeftColor: category.color || colors.primary,
              borderLeftWidth: 4,
            }]}
          >
            <View style={styles.categoryInfo}>
              <View style={[styles.categoryIcon, { backgroundColor: category.color + '20' }]}>
                <Ionicons
                  name={category.icon as any}
                  size={20}
                  color={category.color || colors.primary}
                />
              </View>
              <View>
                <Text style={[styles.categoryName, { color: colors.text }]}>
                  {category.name}
                </Text>
                <Text style={[styles.categoryLimit, { color: colors.text + '80' }]}>
                  Limit: ₹{category.limit.toFixed(2)}
                </Text>
                <Text style={[styles.categorySpent, { color: category.spent > category.limit ? '#F44336' : colors.text + '80' }]}>
                  Spent: ₹{category.spent?.toFixed(2) || '0.00'} ({Math.min(100, Math.round((category.spent / category.limit) * 100))}%)
                </Text>
                <View style={styles.progressBar}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${Math.min(100, (category.spent / category.limit) * 100)}%`,
                        backgroundColor: category.spent > category.limit ? '#F44336' : category.color || colors.primary,
                      }
                    ]}
                  />
                </View>
              </View>
            </View>
            <View style={styles.categoryActions}>
              <TouchableOpacity
                style={[styles.actionButton, { backgroundColor: colors.primary + '20' }]}
                onPress={() => handleEdit(category)}
              >
                <Ionicons name="pencil" size={18} color={colors.primary} />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionButton, { backgroundColor: '#F4433620' }]}
                onPress={() => handleDelete(category.id)}
              >
                <Ionicons name="trash" size={18} color="#F44336" />
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </ScrollView>

      <TouchableOpacity
        style={[styles.addButton, { backgroundColor: colors.primary }]}
        onPress={() => {
          resetForm();
          setIsModalVisible(true);
        }}
      >
        <Ionicons name="add" size={24} color="white" />
        <Text style={styles.addButtonText}>Add Category</Text>
      </TouchableOpacity>

      {/* Add/Edit Category Modal */}
      <Modal
        visible={isModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => {
          setIsModalVisible(false);
          resetForm();
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              {editingCategory ? 'Edit Category' : 'Add New Category'}
            </Text>

            <Text style={[styles.label, { color: colors.text }]}>Category Name</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.background, color: colors.text }]}
              placeholder="e.g., Groceries, Rent, Entertainment"
              placeholderTextColor={colors.text + '80'}
              value={formData.name}
              onChangeText={(text) => handleInputChange('name', text)}
            />

            <Text style={[styles.label, { color: colors.text }]}>Monthly Limit (₹)</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.background, color: colors.text }]}
              placeholder="0.00"
              placeholderTextColor={colors.text + '80'}
              keyboardType="numeric"
              value={formData.limit}
              onChangeText={(text) => handleInputChange('limit', text)}
            />

            <Text style={[styles.label, { color: colors.text }]}>Color</Text>
            <View style={styles.colorOptions}>
              {colorOptions.map((color) => (
                <TouchableOpacity
                  key={color}
                  style={[
                    styles.colorOption,
                    { backgroundColor: color },
                    formData.color === color && styles.selectedColor
                  ]}
                  onPress={() => handleInputChange('color', color)}
                >
                  {formData.color === color && (
                    <Ionicons name="checkmark" size={20} color="white" />
                  )}
                </TouchableOpacity>
              ))}
            </View>

            <Text style={[styles.label, { color: colors.text }]}>Icon</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.iconOptions}
            >
              {iconOptions.map((icon) => (
                <TouchableOpacity
                  key={icon}
                  style={[
                    styles.iconOption,
                    formData.icon === icon && { backgroundColor: formData.color + '40' }
                  ]}
                  onPress={() => handleInputChange('icon', icon)}
                >
                  <Ionicons
                    name={icon as any}
                    size={24}
                    color={formData.icon === icon ? formData.color : colors.text + '80'}
                  />
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, { borderColor: colors.border }]}
                onPress={() => {
                  setIsModalVisible(false);
                  resetForm();
                }}
              >
                <Text style={[styles.modalButtonText, { color: colors.text }]}>
                  Cancel
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: colors.primary }]}
                onPress={handleSubmit}
              >
                <Text style={[styles.modalButtonText, { color: 'white' }]}>
                  {editingCategory ? 'Update' : 'Add'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <ThemedAlert
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        buttons={alertConfig.buttons}
        onDismiss={hideAlert}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    opacity: 0.7,
  },
  categoriesList: {
    flex: 1,
    marginBottom: 16,
  },
  categoryCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  categoryInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  categoryIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  categoryName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  categoryLimit: {
    fontSize: 12,
    marginBottom: 2,
  },
  categorySpent: {
    fontSize: 12,
    marginBottom: 4,
  },
  progressBar: {
    height: 4,
    backgroundColor: '#E0E0E0',
    borderRadius: 2,
    marginTop: 4,
    width: '100%',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
  categoryActions: {
    flexDirection: 'row',
  },
  actionButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  addButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    padding: 16,
  },
  modalContent: {
    borderRadius: 16,
    padding: 24,
    maxHeight: '80%',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 24,
    textAlign: 'center',
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
    marginTop: 16,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  colorOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 8,
  },
  colorOption: {
    width: 40,
    height: 40,
    borderRadius: 20,
    margin: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectedColor: {
    borderWidth: 2,
    borderColor: 'white',
    elevation: 4,
  },
  iconOptions: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  iconOption: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 24,
  },
  modalButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    marginHorizontal: 4,
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});
