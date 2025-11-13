import { useState } from 'react';
import { z } from 'zod';
import { validateData } from '../utils/validation';

export function useFormValidation<T>(schema: z.ZodSchema<T>) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const validate = (data: any): { success: boolean; data?: T } => {
    const result = validateData(schema, data);

    if (!result.success && result.errors) {
      setErrors(result.errors);
      return { success: false };
    }

    setErrors({});
    return { success: true, data: result.data };
  };

  const validateField = (fieldName: string, _value: any, allData: any) => {
    try {
      // Validate the entire object to get proper context
      const result = validateData(schema, allData);

      if (!result.success && result.errors) {
        // Only set error for this specific field
        if (result.errors[fieldName]) {
          setErrors(prev => ({ ...prev, [fieldName]: result.errors![fieldName] }));
        } else {
          // Clear error if field is now valid
          setErrors(prev => {
            const newErrors = { ...prev };
            delete newErrors[fieldName];
            return newErrors;
          });
        }
      } else {
        // Clear all errors if validation passes
        setErrors(prev => {
          const newErrors = { ...prev };
          delete newErrors[fieldName];
          return newErrors;
        });
      }
    } catch (error) {
      // Ignore validation errors during partial validation
    }
  };

  const touchField = (fieldName: string) => {
    setTouched(prev => ({ ...prev, [fieldName]: true }));
  };

  const getFieldError = (fieldName: string): string | undefined => {
    // Only show error if field has been touched
    return touched[fieldName] ? errors[fieldName] : undefined;
  };

  const clearErrors = () => {
    setErrors({});
    setTouched({});
  };

  const hasErrors = () => Object.keys(errors).length > 0;

  return {
    errors,
    touched,
    validate,
    validateField,
    touchField,
    getFieldError,
    clearErrors,
    hasErrors,
  };
}
