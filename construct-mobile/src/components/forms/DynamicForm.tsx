import React from 'react';
import { View } from 'react-native';
import { Control } from 'react-hook-form';
import { FormSchema } from '../../lib/forms/schema-types';
import { FieldRenderer } from './FieldRenderer';

interface DynamicFormProps {
  schema: FormSchema;
  control: Control<any>;
}

export function DynamicForm({ schema, control }: DynamicFormProps) {
  return (
    <View>
      {schema.fields.map((field) => (
        <FieldRenderer key={field.key} field={field} control={control} />
      ))}
    </View>
  );
}
