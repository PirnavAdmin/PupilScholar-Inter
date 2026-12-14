import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Card from '../../../components/Card';
import Button from '../../../components/Button';
import Input from '../../../components/Input';
import superAdminMobileApi from '../services/superAdminMobileApi';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

const SECTIONS = [
  { id: 'branding', label: 'Branding' },
  { id: 'hero', label: 'Hero' },
  { id: 'contact', label: 'Contact & Footer' },
];

export default function SaLandingConfigScreen() {
  const [section, setSection] = useState('branding');
  const [rawConfig, setRawConfig] = useState({});
  const [brandName, setBrandName] = useState('PIRNAV');
  const [brandBadge, setBrandBadge] = useState('Campus Cloud');
  const [demoButtonText, setDemoButtonText] = useState('Request Demo');
  const [portalButtonText, setPortalButtonText] = useState('Portal Login');
  const [eyebrow, setEyebrow] = useState('');
  const [headline, setHeadline] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [supportEmail, setSupportEmail] = useState('');
  const [supportPhone, setSupportPhone] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [footerCopyright, setFooterCopyright] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);

  const loadConfig = useCallback(async (isPull = false) => {
    if (isPull) setRefreshing(true);
    try {
      const cfg = await superAdminMobileApi.getLandingConfig();
      if (cfg && typeof cfg === 'object') {
        setRawConfig(cfg);
        setBrandName(cfg.brandName || cfg.BrandName || 'PIRNAV');
        setBrandBadge(cfg.brandBadge || cfg.BrandBadge || '');
        setDemoButtonText(cfg.demoButtonText || 'Request Demo');
        setPortalButtonText(cfg.portalButtonText || 'Portal Login');
        setEyebrow(cfg.eyebrow || cfg.heroEyebrow || '');
        setHeadline(cfg.headline || cfg.heroHeadline || '');
        setSubtitle(cfg.subtitle || cfg.heroSubtitle || '');
        setSupportEmail(cfg.supportEmail || cfg.contactEmail || '');
        setSupportPhone(cfg.supportPhone || cfg.contactPhone || '');
        setWhatsappNumber(cfg.whatsappNumber || '');
        setFooterCopyright(cfg.footerCopyright || '');
      }
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadConfig(false);
    }, [loadConfig])
  );

  const handleSave = async () => {
    if (!brandName.trim()) {
      Alert.alert('Validation', 'Platform Brand Name is required.');
      return;
    }
    try {
      setBusy(true);
      await superAdminMobileApi.saveLandingConfig({
        ...rawConfig,
        brandName: brandName.trim(),
        brandBadge: brandBadge.trim(),
        demoButtonText: demoButtonText.trim(),
        portalButtonText: portalButtonText.trim(),
        eyebrow: eyebrow.trim(),
        headline: headline.trim(),
        subtitle: subtitle.trim(),
        supportEmail: supportEmail.trim(),
        supportPhone: supportPhone.trim(),
        whatsappNumber: whatsappNumber.trim(),
        footerCopyright: footerCopyright.trim(),
      });
      await loadConfig(false);
      Alert.alert('Saved', 'Landing page configuration updated cleanly.');
    } catch (err) {
      Alert.alert('Save Failed', err?.message || 'Unable to save landing configuration.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.root}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadConfig(true)}
            colors={[colors.primary]}
          />
        }
      >
        <Card style={styles.card}>
          <Text style={styles.title}>Landing Page Editor</Text>
          <View style={styles.chipWrap}>
            {SECTIONS.map((s) => (
              <TouchableOpacity
                key={s.id}
                style={[styles.chip, section === s.id && styles.chipActive]}
                onPress={() => setSection(s.id)}
              >
                <Text style={[styles.chipText, section === s.id && styles.chipTextActive]}>
                  {s.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </Card>

        {section === 'branding' ? (
          <Card style={styles.card}>
            <Input label="Brand Name *" value={brandName} onChangeText={setBrandName} />
            <Input label="Header Badge" value={brandBadge} onChangeText={setBrandBadge} />
            <Input label="Demo CTA Label" value={demoButtonText} onChangeText={setDemoButtonText} />
            <Input label="Portal Login CTA" value={portalButtonText} onChangeText={setPortalButtonText} />
          </Card>
        ) : null}

        {section === 'hero' ? (
          <Card style={styles.card}>
            <Input label="Hero Eyebrow" value={eyebrow} onChangeText={setEyebrow} />
            <Input label="Main Headline" value={headline} onChangeText={setHeadline} multiline />
            <Input label="Hero Subtitle" value={subtitle} onChangeText={setSubtitle} multiline />
          </Card>
        ) : null}

        {section === 'contact' ? (
          <Card style={styles.card}>
            <Input
              label="Support Email"
              keyboardType="email-address"
              value={supportEmail}
              onChangeText={setSupportEmail}
            />
            <Input
              label="Support Phone"
              keyboardType="phone-pad"
              value={supportPhone}
              onChangeText={setSupportPhone}
            />
            <Input
              label="WhatsApp Number"
              keyboardType="phone-pad"
              value={whatsappNumber}
              onChangeText={setWhatsappNumber}
            />
            <Input label="Footer Copyright" value={footerCopyright} onChangeText={setFooterCopyright} />
          </Card>
        ) : null}

        <Button
          title={busy ? 'Publishing Changes...' : 'Save & Publish Landing Config'}
          disabled={busy}
          onPress={handleSave}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.sm },
  card: { padding: 14, gap: 10 },
  title: { ...typography.subtitle, color: colors.text },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  chipText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  chipTextActive: { color: colors.primary, fontWeight: '700' },
});
