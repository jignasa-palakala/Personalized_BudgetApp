import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface CategoryGoalsContextType {
  goals: Record<string, number>;
  setGoal: (category: string, amount: number) => Promise<void>;
  getGoal: (category: string) => number | undefined;
}

const CategoryGoalsContext = createContext<CategoryGoalsContextType | undefined>(undefined);

const STORAGE_KEY = '@category_goals';

export const CategoryGoalsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [goals, setGoals] = useState<Record<string, number>>({});

  // Load goals from AsyncStorage on mount
  useEffect(() => {
    const loadGoals = async () => {
      try {
        const savedGoals = await AsyncStorage.getItem(STORAGE_KEY);
        if (savedGoals) {
          setGoals(JSON.parse(savedGoals));
        }
      } catch (error) {
        console.error('Failed to load category goals', error);
      }
    };
    loadGoals();
  }, []);

  const setGoal = async (category: string, amount: number) => {
    try {
      const newGoals = { ...goals, [category]: amount };
      setGoals(newGoals);
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newGoals));
    } catch (error) {
      console.error('Failed to save category goal', error);
    }
  };

  const getGoal = (category: string): number | undefined => {
    return goals[category];
  };

  return (
    <CategoryGoalsContext.Provider value={{ goals, setGoal, getGoal }}>
      {children}
    </CategoryGoalsContext.Provider>
  );
};

export const useCategoryGoals = (): CategoryGoalsContextType => {
  const context = useContext(CategoryGoalsContext);
  if (!context) {
    throw new Error('useCategoryGoals must be used within a CategoryGoalsProvider');
  }
  return context;
};

export default CategoryGoalsContext;
