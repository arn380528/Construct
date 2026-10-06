import React from 'react';
import { View, Text, TextInput, Switch, TouchableOpacity } from 'react-native';
import { Control, Controller, useWatch } from 'react-hook-form';
import { FormField } from '../../lib/forms/schema-types';
import { Picker } from '@react-native-picker/picker';

interface FieldRendererProps {
  field: FormField;
  control: Control<any>;
}

export function FieldRenderer({ field, control }: FieldRendererProps) {
  const isVisible = (field.dependsOn) ? (() => {
    const dependentValue = useWatch({
      control,
      name: field.dependsOn.field,
    });
    return dependentValue === field.dependsOn.value;
  })() : true;

  if (!isVisible) return null;

  return (
    <View className="mb-4">
      <Text className="text-foreground font-medium mb-1">{field.label}</Text>
      {field.description && (
        <Text className="text-muted-foreground text-sm mb-2">{field.description}</Text>
      )}

      <Controller
        control={control}
        name={field.id}
        render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => {
          let inputContent;

          if (field.type === 'boolean') {
            inputContent = (
              <Switch
                value={value || false}
                onValueChange={onChange}
                trackColor={{ false: '#767577', true: '#000' }}
                thumbColor={'#fff'}
              />
            );
          } else if (field.type === 'select') {
            inputContent = (
              <View className="border border-input rounded-md bg-background overflow-hidden">
                <Picker
                  selectedValue={value}
                  onValueChange={onChange}
                  style={{ color: '#000' }}
                  prompt={field.placeholder || "Select an option"}
                >
                  <Picker.Item label={field.placeholder || "Select an option"} value="" color="#999" />
                  {field.options?.map((opt) => (
                    <Picker.Item key={opt.value} label={opt.label} value={opt.value} />
                  ))}
                </Picker>
              </View>
            );
          } else if (field.type === 'number') {
            inputContent = (
              <TextInput
                className="bg-background border border-input rounded-md p-3 text-foreground"
                placeholder={field.placeholder}
                placeholderTextColor="#999"
                keyboardType="numeric"
                onBlur={onBlur}
                onChangeText={(text) => {
                  const num = parseFloat(text);
                  onChange(isNaN(num) ? undefined : num);
                }}
                value={value !== undefined ? String(value) : ''}
              />
            );
          } else {
            // text or textarea
            inputContent = (
              <TextInput
                className="bg-background border border-input rounded-md p-3 text-foreground"
                placeholder={field.placeholder}
                placeholderTextColor="#999"
                onBlur={onBlur}
                onChangeText={onChange}
                value={value || ''}
                multiline={field.type === 'textarea'}
                numberOfLines={field.type === 'textarea' ? 4 : 1}
                textAlignVertical={field.type === 'textarea' ? 'top' : 'center'}
              />
            );
          }

          return (
            <View>
              {inputContent}
              {error && <Text className="text-destructive text-sm mt-1">{error.message}</Text>}
            </View>
          );
        }}
      />
    </View>
  );
}
