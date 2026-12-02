import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius, shadows } from '../../../utils/theme';
import { useParent, formatParentDate } from '../context/ParentContext';
import { parentApi } from '../services/parentApi';
import ActiveChildBanner from '../components/ActiveChildBanner';
import ParentSheetModal from '../components/ParentSheetModal';

export default function ParentDocumentsScreen() {
  const { child } = useParent();
  const [certs, setCerts] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');

  const [previewDoc, setPreviewDoc] = useState(null);
  const [requestVisible, setRequestVisible] = useState(false);
  const [templatePickerVisible, setTemplatePickerVisible] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState(null);
  const [purpose, setPurpose] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = async (q = '') => {
    try {
      const [cRes, tRes] = await Promise.all([
        parentApi.getStudentCertificates(q).catch(() => []),
        parentApi.getActiveCertificateTemplates().catch(() => []),
      ]);
      const cList = Array.isArray(cRes) ? cRes : (cRes?.certificates || cRes?.items || []);
      const tList = Array.isArray(tRes) ? tRes : (tRes?.templates || tRes?.items || []);
      setCerts(cList);
      setTemplates(tList);
      if (tList.length > 0 && !selectedTemplateId) {
        setSelectedTemplateId(tList[0].id || tList[0].templateId);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [child?.id]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await loadData(search);
    } finally {
      setRefreshing(false);
    }
  };

  const filteredCerts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (Array.isArray(certs) ? certs : []).filter((c) => {
      if (!q) return true;
      const hay = `${c.title || c.certificateType || ''} ${c.referenceNumber || c.certificateNumber || ''} ${c.purpose || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [certs, search]);

  const templateOptions = useMemo(
    () =>
      templates.map((t) => ({
        label: t.name || t.templateName || t.certificateType || 'Certificate',
        subtitle: t.description || undefined,
        value: t.id || t.templateId,
      })),
    [templates]
  );

  const activeTemplate = templates.find((t) => (t.id || t.templateId) === selectedTemplateId);

  const handleOpenPreview = async (doc) => {
    setPreviewDoc(doc);
    if (doc.id) {
      try {
        const detail = await parentApi.getCertificatePreview(doc.id);
        if (detail && typeof detail === 'object') {
          setPreviewDoc({ ...doc, ...detail });
        }
      } catch {
        // Fallback to list row details
      }
    }
  };

  const handleDownload = (doc) => {
    const url = parentApi.getCertificateDownloadUrl(doc.id || doc.certificateId);
    Linking.openURL(url).catch(() => Alert.alert('Download', 'Unable to open certificate download link.'));
  };

  const handleRequestSubmit = async () => {
    if (!child?.id) {
      Alert.alert('Select Student', 'No active child selected.');
      return;
    }
    if (!purpose.trim()) {
      Alert.alert('Purpose Required', 'Please specify the purpose for this certificate request.');
      return;
    }
    setSubmitting(true);
    try {
      await parentApi.requestStudentCertificate({
        studentId: child.id,
        templateId: selectedTemplateId || undefined,
        certificateType: activeTemplate?.name || activeTemplate?.templateName || 'Bonafide Certificate',
        purpose: purpose.trim(),
      });
      setRequestVisible(false);
      setPurpose('');
      Alert.alert('Submitted', 'Certificate request submitted successfully.');
      await loadData(search);
    } catch (e) {
      Alert.alert('Request Failed', e?.message || 'Unable to submit certificate request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
    >
      <ActiveChildBanner />

      <TouchableOpacity style={styles.requestBanner} onPress={() => setRequestVisible(true)}>
        <View style={{ flex: 1 }}>
          <Text style={styles.reqTitle}>Request New Certificate</Text>
          <Text style={styles.reqSub}>Bonafide, Study, Character, Fee Paid & Transfer certificates</Text>
        </View>
        <View style={styles.reqPlus}>
          <Ionicons name="add" size={22} color={colors.primary} />
        </View>
      </TouchableOpacity>

      <View style={styles.searchBox}>
        <Ionicons name="search-outline" size={18} color={colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder="Search certificates or reference numbers..."
          placeholderTextColor={colors.textMuted}
        />
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: spacing.xl }} />
      ) : filteredCerts.length === 0 ? (
        <View style={styles.emptyCard}>
          <Ionicons name="folder-open-outline" size={34} color={colors.textMuted} />
          <Text style={styles.emptyTitle}>No Certificates Issued Yet</Text>
          <Text style={styles.emptySub}>Tap "Request New Certificate" above to raise an official request.</Text>
        </View>
      ) : (
        filteredCerts.map((doc, idx) => {
          const status = doc.status || 'Issued';
          const issued = String(status).toLowerCase().includes('issued') || String(status).toLowerCase().includes('approv');
          return (
            <View key={doc.id || idx} style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.docTitle}>{doc.title || doc.certificateType || doc.templateName || 'Certificate'}</Text>
                <View style={[styles.badge, { backgroundColor: issued ? colors.successLight : colors.warningLight }]}>
                  <Text style={[styles.badgeText, { color: issued ? colors.success : colors.warning }]}>{status}</Text>
                </View>
              </View>
              <Text style={styles.docMeta}>
                Ref: {doc.referenceNumber || doc.certificateNumber || doc.id || 'Pending'} · {formatParentDate(doc.issuedDate || doc.createdAt)}
              </Text>
              {!!doc.purpose && <Text style={styles.docPurpose}>Purpose: {doc.purpose}</Text>}
              <View style={styles.actionsRow}>
                <TouchableOpacity style={styles.btnOutline} onPress={() => handleOpenPreview(doc)}>
                  <Text style={styles.btnOutlineText}>Preview</Text>
                </TouchableOpacity>
                {doc.id && (
                  <TouchableOpacity style={styles.btnPrimary} onPress={() => handleDownload(doc)}>
                    <Ionicons name="download-outline" size={15} color={colors.white} />
                    <Text style={styles.btnPrimaryText}>Download PDF</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          );
        })
      )}

      <Modal visible={!!previewDoc} transparent animationType="slide" onRequestClose={() => setPreviewDoc(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{previewDoc?.title || previewDoc?.certificateType || 'Certificate Preview'}</Text>
              <TouchableOpacity onPress={() => setPreviewDoc(null)}>
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>
            {previewDoc && (
              <View style={{ gap: spacing.xs + 2, paddingBottom: spacing.md }}>
                <Text style={styles.modalLine}>Student: {previewDoc.studentName || child?.name || '—'}</Text>
                <Text style={styles.modalLine}>Reference No: {previewDoc.referenceNumber || previewDoc.certificateNumber || '—'}</Text>
                <Text style={styles.modalLine}>Issued On: {formatParentDate(previewDoc.issuedDate || previewDoc.createdAt)}</Text>
                <Text style={styles.modalLine}>Purpose: {previewDoc.purpose || 'Academic verification'}</Text>
                <Text style={styles.modalLine}>Status: {previewDoc.status || 'Issued'}</Text>
                {previewDoc.id && (
                  <TouchableOpacity style={styles.submitBtn} onPress={() => handleDownload(previewDoc)}>
                    <Text style={styles.submitBtnText}>Download PDF Copy</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </View>
        </View>
      </Modal>

      <Modal visible={requestVisible} transparent animationType="slide" onRequestClose={() => setRequestVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Request Certificate</Text>
              <TouchableOpacity onPress={() => setRequestVisible(false)}>
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>
            <Text style={styles.inputLabel}>Certificate Template</Text>
            <TouchableOpacity style={styles.selectBox} onPress={() => setTemplatePickerVisible(true)}>
              <Text style={styles.selectText}>
                {activeTemplate?.name || activeTemplate?.templateName || 'Bonafide / Study Certificate'}
              </Text>
              <Ionicons name="chevron-down" size={16} color={colors.primary} />
            </TouchableOpacity>
            <Text style={styles.inputLabel}>Purpose / Reason *</Text>
            <TextInput
              style={[styles.input, { height: 80, textAlignVertical: 'top' }]}
              value={purpose}
              onChangeText={setPurpose}
              multiline
              placeholder="e.g. Scholarship renewal, Bank education loan, Passport..."
            />
            <TouchableOpacity style={styles.submitBtn} onPress={handleRequestSubmit} disabled={submitting}>
              {submitting ? <ActivityIndicator color={colors.white} /> : <Text style={styles.submitBtnText}>Submit Request</Text>}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <ParentSheetModal
        visible={templatePickerVisible}
        title="Choose Certificate Type"
        options={templateOptions.length > 0 ? templateOptions : [{ label: 'Bonafide Certificate', value: 'bonafide' }]}
        selectedValue={selectedTemplateId}
        onSelect={(v) => setSelectedTemplateId(v)}
        onClose={() => setTemplatePickerVisible(false)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  requestBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.primary,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    ...shadows.md,
  },
  reqTitle: { fontSize: 15, fontWeight: '700', color: colors.white },
  reqSub: { fontSize: 12, color: 'rgba(255,255,255,0.85)', marginTop: 2, paddingRight: spacing.sm },
  reqPlus: { width: 38, height: 38, borderRadius: borderRadius.full, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.sm + 4,
    marginBottom: spacing.md,
  },
  searchInput: { flex: 1, height: 42, fontSize: 14, color: colors.text },
  emptyCard: { backgroundColor: colors.card, borderRadius: borderRadius.lg, padding: spacing.xl, alignItems: 'center', borderWidth: 1, borderColor: colors.border },
  emptyTitle: { ...typography.subtitle, color: colors.text, marginTop: spacing.sm },
  emptySub: { ...typography.body, color: colors.textSecondary, textAlign: 'center', marginTop: 4 },
  card: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.sm + 4,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  docTitle: { fontSize: 15, fontWeight: '700', color: colors.text, flex: 1 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: borderRadius.full },
  badgeText: { fontSize: 11, fontWeight: '700' },
  docMeta: { fontSize: 12, color: colors.textSecondary, marginTop: 4 },
  docPurpose: { fontSize: 12, color: colors.textMuted, marginTop: 4 },
  actionsRow: { flexDirection: 'row', gap: spacing.xs, marginTop: spacing.sm },
  btnOutline: { flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.md, paddingVertical: 8, alignItems: 'center' },
  btnOutlineText: { fontSize: 12, fontWeight: '700', color: colors.text },
  btnPrimary: { flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 5, backgroundColor: colors.primary, borderRadius: borderRadius.md, paddingVertical: 8 },
  btnPrimaryText: { fontSize: 12, fontWeight: '700', color: colors.white },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.5)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: colors.card, borderTopLeftRadius: borderRadius.xl, borderTopRightRadius: borderRadius.xl, padding: spacing.lg },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  modalTitle: { ...typography.subtitle, color: colors.text, flex: 1 },
  modalLine: { fontSize: 14, color: colors.text },
  inputLabel: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, marginTop: spacing.sm, marginBottom: 4 },
  selectBox: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.md, padding: spacing.sm + 4, backgroundColor: colors.surface },
  selectText: { fontSize: 14, fontWeight: '600', color: colors.text },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.md, padding: spacing.sm + 2, fontSize: 14, color: colors.text, backgroundColor: colors.surface },
  submitBtn: { backgroundColor: colors.primary, borderRadius: borderRadius.md, paddingVertical: spacing.sm + 4, alignItems: 'center', marginTop: spacing.md },
  submitBtnText: { fontSize: 14, fontWeight: '700', color: colors.white },
});
