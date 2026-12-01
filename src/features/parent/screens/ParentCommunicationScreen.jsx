import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Card from '../../../components/Card';
import Button from '../../../components/Button';
import Badge from '../../../components/Badge';
import Input from '../../../components/Input';
import { useParent } from '../context/ParentContext';
import { parentApi } from '../services/parentApi';
import { colors, spacing, typography } from '../../../utils/theme';

export default function ParentCommunicationScreen() {
  const { activeChild } = useParent();
  const [messages, setMessages] = useState([]);
  const [subject, setSubject] = useState('');
  const [messageText, setMessageText] = useState('');
  const [sending, setSending] = useState(false);

  const loadMessages = useCallback(async () => {
    const res = await parentApi.getMessages();
    setMessages(Array.isArray(res.data) ? res.data : []);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadMessages();
    }, [loadMessages])
  );

  const handleSend = async () => {
    if (!subject.trim() || !messageText.trim()) {
      Alert.alert('Validation', 'Please enter subject and message.');
      return;
    }
    setSending(true);
    try {
      await parentApi.sendMessage({
        recipient: `${activeChild?.classTeacher || 'Dr. Anitha Rao'} (Class Teacher)`,
        subject: subject.trim(),
        message: messageText.trim(),
      });
      setSubject('');
      setMessageText('');
      await loadMessages();
      Alert.alert('Sent', 'Message delivered to Class Teacher.');
    } finally {
      setSending(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Card style={styles.teacherCard} padding={spacing.md}>
        <Text style={styles.teacherLabel}>Assigned Class Teacher</Text>
        <Text style={styles.teacherName}>
          {activeChild?.classTeacher || 'Dr. Anitha Rao'}
        </Text>
        <Text style={styles.teacherPhone}>
          {activeChild?.classTeacherPhone || '+91 98480 12345'} • Student: {activeChild?.name || 'niharika'}
        </Text>
      </Card>

      <Card style={styles.formCard} padding={spacing.md}>
        <Text style={styles.sectionTitle}>Message Class Teacher</Text>
        <Input
          label="Subject"
          placeholder="e.g. Leave / Attendance Inquiry"
          value={subject}
          onChangeText={setSubject}
          icon="chatbubble-outline"
        />
        <Input
          label="Message"
          placeholder="Write your message here..."
          value={messageText}
          onChangeText={setMessageText}
          icon="document-text-outline"
        />
        <Button
          title="Send Message"
          variant="primary"
          loading={sending}
          onPress={handleSend}
          style={{ marginTop: spacing.sm }}
        />
      </Card>

      <Text style={styles.sectionTitle}>Recent Messages</Text>
      {messages.map((msg) => (
        <Card key={msg.id} style={styles.msgCard} padding={spacing.md}>
          <View style={styles.topRow}>
            <Text style={styles.msgSubject}>{msg.subject}</Text>
            <Badge text={msg.status} variant="info" />
          </View>
          <Text style={styles.msgMeta}>
            To: {msg.recipient} • {msg.date}
          </Text>
          <Text style={styles.msgBody}>{msg.message}</Text>
        </Card>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
  },
  teacherCard: {
    marginBottom: spacing.md,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
  },
  teacherLabel: {
    ...typography.caption,
  },
  teacherName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginTop: 2,
  },
  teacherPhone: {
    ...typography.caption,
    color: colors.secondary,
    marginTop: 2,
  },
  formCard: {
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.title,
    fontSize: 16,
    marginBottom: spacing.sm,
  },
  msgCard: {
    marginBottom: spacing.xs + 2,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  msgSubject: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
    flex: 1,
    marginRight: spacing.sm,
  },
  msgMeta: {
    ...typography.caption,
    marginBottom: 4,
  },
  msgBody: {
    ...typography.body,
    fontSize: 13,
    color: colors.textSecondary,
  },
});
