import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  SafeAreaView,
  Image,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFaculty, computeProfileCompletion } from '../context/FacultyContext';
import { useAuth } from '../../../context/AuthContext';
import { facultyApi } from '../services/facultyApi';
import Card from '../../../components/Card';
import Input from '../../../components/Input';
import Button from '../../../components/Button';
import Badge from '../../../components/Badge';
import SelectSheetModal from '../components/SelectSheetModal';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

const STEPS = [
  { key: 'personal', label: '1. Personal', icon: 'person-outline' },
  { key: 'bank', label: '2. Bank & Statutory', icon: 'card-outline' },
  { key: 'address', label: '3. Address', icon: 'location-outline' },
  { key: 'experience', label: '4. Experience', icon: 'briefcase-outline' },
  { key: 'documents', label: '5. Documents', icon: 'document-attach-outline' },
  { key: 'preview', label: '6. Review & Submit', icon: 'checkmark-done-outline' },
];

const GENDER_OPTIONS = [
  { label: 'Male', value: 'Male' },
  { label: 'Female', value: 'Female' },
  { label: 'Other', value: 'Other' },
];

const MARITAL_OPTIONS = [
  { label: 'Married', value: 'Married' },
  { label: 'Single', value: 'Single' },
  { label: 'Other', value: 'Other' },
];

const ACCOUNT_TYPE_OPTIONS = [
  { label: 'Salary Account', value: 'Salary Account' },
  { label: 'Savings Account', value: 'Savings Account' },
  { label: 'Current Account', value: 'Current Account' },
];

const FACULTY_INDIAN_BANKS = [
  'State Bank of India',
  'HDFC Bank',
  'ICICI Bank',
  'Axis Bank',
  'Kotak Mahindra Bank',
  'Punjab National Bank',
  'Bank of Baroda',
  'Canara Bank',
  'Union Bank of India',
  'Indian Bank',
  'IndusInd Bank',
  'Yes Bank',
  'IDBI Bank',
  'Federal Bank',
  'Bank of India',
  'Central Bank of India',
  'Indian Overseas Bank',
  'UCO Bank',
  'Other Bank',
].map((b) => ({ label: b, value: b }));

const DOC_TYPE_OPTIONS = [
  { label: 'Degree Certificate', value: 'Degree Certificate' },
  { label: 'Aadhaar Card Copy', value: 'Aadhaar Card Copy' },
  { label: 'PAN Card Copy', value: 'PAN Card Copy' },
  { label: 'Experience Letter', value: 'Experience Letter' },
  { label: 'Bank Passbook / Cheque', value: 'Bank Passbook / Cheque' },
  { label: 'Other Document', value: 'Other' },
];

const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const PIN_REGEX = /^[1-9][0-9]{5}$/;

export default function FacultyProfileScreen({ navigation, route, onLogout }) {
  const insets = useSafeAreaInsets();
  const {
    staffId,
    profile,
    photoUrl,
    setProfile,
    isPortalUnlocked,
    refreshFacultyContext,
  } = useFaculty();
  const { logout } = useAuth();

  const [activeStep, setActiveStep] = useState(
    typeof route?.params?.stepIndex === 'number' ? route.params.stepIndex : 0
  );

  useEffect(() => {
    if (typeof route?.params?.stepIndex === 'number') {
      setActiveStep(route.params.stepIndex);
    }
  }, [route?.params?.stepIndex]);
  const [form, setForm] = useState({});
  const [confirmAccountNumber, setConfirmAccountNumber] = useState('');
  const [saving, setSaving] = useState(false);
  const [pinLoading, setPinLoading] = useState(false);
  const [pinAreas, setPinAreas] = useState([]);
  const [imgError, setImgError] = useState(false);

  // Select sheets
  const [sheetConfig, setSheetConfig] = useState(null);

  // Add Experience Modal
  const [expModalOpen, setExpModalOpen] = useState(false);
  const [expDraft, setExpDraft] = useState({
    institution: '',
    designation: '',
    fromDate: '',
    toDate: '',
    subjectsTeached: '',
    totalExp: '',
  });

  // Add Document Modal
  const [docModalOpen, setDocModalOpen] = useState(false);
  const [docDraft, setDocDraft] = useState({
    type: 'Degree Certificate',
    name: '',
    format: 'PDF',
  });

  useEffect(() => {
    if (profile) {
      const bank = profile.bankDetails || {};
      const ec = profile.emergencyContact || {};
      const rawExp = Array.isArray(profile.experienceList)
        ? profile.experienceList
        : Array.isArray(profile.experience)
        ? profile.experience
        : [];
      const rawDocs = Array.isArray(profile.documentsList)
        ? profile.documentsList
        : Array.isArray(profile.documents)
        ? profile.documents
        : [];
      const acctNo = profile.accountNumber || bank.accountNumber || '';
      setForm({
        ...profile,
        dob: profile.dateOfBirth || profile.dob || '',
        aadhaar: profile.aadhaarNumber || profile.aadhaar || '',
        pan: profile.panNumber || profile.pan || '',
        bankName: profile.bankName || bank.bankName || '',
        accountHolder: profile.accountHolderName || profile.accountHolder || bank.accountHolderName || '',
        accountNumber: acctNo,
        ifsc: profile.ifscCode || profile.ifsc || bank.ifscCode || '',
        branch: profile.branchName || profile.branch || bank.branchName || '',
        accountType: profile.accountType || bank.accountType || 'Salary Account',
        uanNumber: profile.uanNumber || profile.pfNumber || bank.uanNumber || bank.pfNumber || '',
        pin: profile.pincode || profile.pin || '',
        emergencyContactName: profile.emergencyContactName || ec.name || '',
        emergencyContactMobile: profile.emergencyContactMobile || ec.mobile || '',
        emergencyContactRelation: profile.emergencyContactRelation || ec.relation || '',
        experience: rawExp,
        documents: rawDocs,
      });
      setConfirmAccountNumber(acctNo);
    }
  }, [profile]);

  const completionPct = useMemo(() => computeProfileCompletion(form), [form]);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handlePincodeLookup = async () => {
    const cleanPin = String(form.pin || '').trim();
    if (!PIN_REGEX.test(cleanPin)) {
      Alert.alert('Invalid PIN Code', 'Enter a valid 6-digit Indian PIN code.');
      return;
    }
    setPinLoading(true);
    try {
      const res = await facultyApi.lookupPincode(cleanPin);
      const data = res?.data;
      if (data?.found) {
        setForm((prev) => ({
          ...prev,
          country: data.country || 'India',
          state: data.state || prev.state,
          district: data.district || prev.district,
          city: data.city || prev.city,
        }));
        setPinAreas(Array.isArray(data.areas) ? data.areas : []);
        Alert.alert('PIN Verified', `${data.city}, ${data.state} auto-filled.`);
      } else {
        Alert.alert('Not Found', 'No postal record found for this PIN code.');
      }
    } catch (err) {
      Alert.alert('Lookup Failed', err?.message || 'Unable to verify PIN code.');
    } finally {
      setPinLoading(false);
    }
  };

  const validateBankStep = () => {
    const ifsc = String(form.ifsc || '').trim().toUpperCase();
    if (ifsc && !IFSC_REGEX.test(ifsc)) {
      Alert.alert('Invalid IFSC', 'IFSC must follow standard format (e.g., SBIN0001234).');
      return false;
    }
    if (form.accountNumber && confirmAccountNumber && form.accountNumber !== confirmAccountNumber) {
      Alert.alert('Account Mismatch', 'Account number and Confirm Account number do not match.');
      return false;
    }
    const uan = String(form.uanNumber || '').trim();
    if (uan && !/^\d{12}$/.test(uan)) {
      Alert.alert('Invalid UAN', 'UAN number must be 12 digits if provided.');
      return false;
    }
    return true;
  };

  const buildProfilePayload = () => {
    const cleanIfsc = String(form.ifsc || '').trim().toUpperCase();
    const cleanPan = String(form.pan || '').trim().toUpperCase();
    return {
      ...form,
      dateOfBirth: form.dob || form.dateOfBirth || null,
      ifsc: cleanIfsc,
      ifscCode: cleanIfsc,
      branchName: form.branch || '',
      accountHolderName: form.accountHolder || '',
      pan: cleanPan,
      panNumber: cleanPan,
      aadhaarNumber: form.aadhaar || '',
      pincode: form.pin || '',
      experienceList: form.experience || [],
      documentsList: form.documents || [],
    };
  };

  const handleSaveDraft = async () => {
    if (activeStep === 1 && !validateBankStep()) return;
    setSaving(true);
    try {
      const payload = buildProfilePayload();
      const res = await facultyApi.saveProfileDraft(staffId, payload);
      if (res?.data) setProfile(res.data);
      Alert.alert('Draft Saved', 'Your profile details have been saved.');
    } catch (err) {
      Alert.alert('Save Failed', err?.message || 'Unable to save draft.');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitProfile = async () => {
    if (!validateBankStep()) return;
    if (!form.emergencyContactName || !form.emergencyContactMobile) {
      Alert.alert('Missing Emergency Contact', 'Please provide an emergency contact name and mobile number before submitting.');
      return;
    }
    Alert.alert(
      'Submit Onboarding Profile',
      'Submit your profile for HR / Admin verification?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Submit',
          onPress: async () => {
            setSaving(true);
            try {
              const res = await facultyApi.submitProfile(staffId, buildProfilePayload());
              if (res?.data) setProfile(res.data);
              await refreshFacultyContext();
              Alert.alert('Submitted', 'Profile submitted for verification.');
            } catch (err) {
              Alert.alert('Submit Failed', err?.message || 'Could not submit profile.');
            } finally {
              setSaving(false);
            }
          },
        },
      ]
    );
  };

  const handleAddExperience = () => {
    if (!expDraft.institution.trim() || !expDraft.designation.trim()) {
      Alert.alert('Required Fields', 'Please enter Institution Name and Designation.');
      return;
    }
    const nextItem = {
      id: Date.now(),
      ...expDraft,
      status: 'Pending Verification',
    };
    setForm((prev) => ({
      ...prev,
      experience: [...(prev.experience || []), nextItem],
    }));
    setExpDraft({ institution: '', designation: '', fromDate: '', toDate: '', subjectsTeached: '', totalExp: '' });
    setExpModalOpen(false);
  };

  const handleRemoveExperience = (id) => {
    setForm((prev) => ({
      ...prev,
      experience: (prev.experience || []).filter((e) => e.id !== id),
    }));
  };

  const handleAddDocument = () => {
    if (!docDraft.name.trim()) {
      Alert.alert('Required Field', 'Enter a document filename (e.g., PAN_Card.pdf).');
      return;
    }
    const nextDoc = {
      id: Date.now(),
      name: docDraft.name.trim(),
      type: docDraft.type,
      format: docDraft.format || 'PDF',
      size: 'Attached',
      date: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      status: 'Uploaded',
    };
    setForm((prev) => ({
      ...prev,
      documents: [...(prev.documents || []), nextDoc],
    }));
    setDocDraft({ type: 'Degree Certificate', name: '', format: 'PDF' });
    setDocModalOpen(false);
  };

  const handleRemoveDocument = (id) => {
    setForm((prev) => ({
      ...prev,
      documents: (prev.documents || []).filter((d) => d.id !== id),
    }));
  };

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out of the Faculty Portal?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: () => {
          if (typeof onLogout === 'function') {
            onLogout();
          } else {
            logout();
          }
        },
      },
    ]);
  };

  const displayStatus = form.profileStatus || 'Completed';

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingBottom: Math.max(insets.bottom, spacing.md) + spacing.lg },
        ]}
      >
        {/* Onboarding Gate Banner if locked */}
        {!isPortalUnlocked ? (
          <Card style={styles.gateBanner} variant="outlined">
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
              <Ionicons name="lock-closed" size={22} color={colors.warning} />
              <View style={{ flex: 1 }}>
                <Text style={styles.gateTitle}>Onboarding Verification Required</Text>
                <Text style={styles.gateDesc}>
                  Other teaching modules unlock once your profile is submitted and verified by HR/Admin.
                </Text>
              </View>
            </View>
          </Card>
        ) : null}

        {/* Summary Card */}
        <Card style={styles.headerCard}>
          <View style={styles.profileTop}>
            <View style={styles.avatar}>
              {photoUrl && !imgError ? (
                <Image
                  source={{ uri: photoUrl }}
                  style={{ width: 56, height: 56, borderRadius: 28 }}
                  onError={() => setImgError(true)}
                />
              ) : (
                <Text style={styles.avatarText}>
                  {String(form.firstName || 'F')[0]}
                  {String(form.lastName || 'S')[0]}
                </Text>
              )}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.fullName}>
                {form.fullName || `${form.firstName || ''} ${form.lastName || ''}`.trim() || 'Faculty Member'}
              </Text>
              <Text style={styles.roleLine}>
                {form.designation || 'Lecturer'} • {form.department || 'Faculty'}
              </Text>
              <View style={styles.badgeRow}>
                <Badge text={form.employeeId || 'FAC-ID'} variant="info" />
                <Badge
                  text={displayStatus}
                  variant={isPortalUnlocked ? 'success' : 'warning'}
                />
              </View>
            </View>
          </View>

          {staffId ? (
            <View style={styles.docLinkRow}>
              <TouchableOpacity
                style={styles.docLinkBtn}
                onPress={() => {
                  const url = form.offerLetterUrl || facultyApi.getOfferLetterUrl(staffId);
                  if (url) Linking.openURL(url).catch(() => Alert.alert('Unavailable', 'Offer letter link could not be opened.'));
                }}
              >
                <Ionicons name="document-text-outline" size={14} color={colors.primary} />
                <Text style={styles.docLinkText}>Offer Letter</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.docLinkBtn}
                onPress={() => {
                  const url = facultyApi.getProfilePdfUrl(staffId);
                  if (url) Linking.openURL(url).catch(() => Alert.alert('Unavailable', 'Profile PDF could not be opened.'));
                }}
              >
                <Ionicons name="download-outline" size={14} color={colors.primary} />
                <Text style={styles.docLinkText}>Profile PDF</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          <View style={styles.progressWrap}>
            <View style={styles.progressLabelRow}>
              <Text style={styles.progressLabel}>Profile Completion</Text>
              <Text style={styles.progressPct}>{completionPct}%</Text>
            </View>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${Math.min(100, completionPct)}%` }]} />
            </View>
          </View>
        </Card>

        {/* 6-Step Vertical Wrapped Stepper (Zero Horizontal Scroll) */}
        <View style={styles.stepperGrid}>
          {STEPS.map((st, idx) => {
            const active = activeStep === idx;
            return (
              <TouchableOpacity
                key={st.key}
                style={[styles.stepTile, active && styles.stepTileActive]}
                onPress={() => setActiveStep(idx)}
              >
                <Ionicons
                  name={st.icon}
                  size={16}
                  color={active ? colors.white : colors.primary}
                />
                <Text style={[styles.stepTileText, active && styles.stepTileTextActive]} numberOfLines={1}>
                  {st.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Step Content */}
        {activeStep === 0 ? (
          <Card style={styles.stepCard}>
            <Text style={styles.cardHeading}>Personal & Identity Details</Text>
            <Input label="First Name" value={form.firstName || ''} onChangeText={(v) => updateField('firstName', v)} />
            <Input label="Middle Name" value={form.middleName || ''} onChangeText={(v) => updateField('middleName', v)} />
            <Input label="Last Name" value={form.lastName || ''} onChangeText={(v) => updateField('lastName', v)} />

            <TouchableOpacity
              style={styles.selectBox}
              onPress={() =>
                setSheetConfig({
                  title: 'Select Gender',
                  options: GENDER_OPTIONS,
                  value: form.gender,
                  onSelect: (o) => updateField('gender', o.value),
                })
              }
            >
              <Text style={styles.selectLabel}>Gender</Text>
              <View style={styles.selectInner}>
                <Text style={styles.selectVal}>{form.gender || 'Select Gender'}</Text>
                <Ionicons name="chevron-down" size={18} color={colors.textSecondary} />
              </View>
            </TouchableOpacity>

            <Input
              label="Date of Birth (YYYY-MM-DD)"
              value={form.dob || ''}
              onChangeText={(v) => updateField('dob', v)}
              placeholder="1988-06-15"
            />

            <TouchableOpacity
              style={styles.selectBox}
              onPress={() =>
                setSheetConfig({
                  title: 'Marital Status',
                  options: MARITAL_OPTIONS,
                  value: form.maritalStatus,
                  onSelect: (o) => updateField('maritalStatus', o.value),
                })
              }
            >
              <Text style={styles.selectLabel}>Marital Status</Text>
              <View style={styles.selectInner}>
                <Text style={styles.selectVal}>{form.maritalStatus || 'Select Status'}</Text>
                <Ionicons name="chevron-down" size={18} color={colors.textSecondary} />
              </View>
            </TouchableOpacity>

            <Input
              label="Mobile Number"
              value={form.mobile || ''}
              onChangeText={(v) => updateField('mobile', v)}
              keyboardType="phone-pad"
            />
            <Input
              label="Official Email"
              value={form.email || ''}
              onChangeText={(v) => updateField('email', v)}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <Input
              label="Blood Group"
              value={form.bloodGroup || ''}
              onChangeText={(v) => updateField('bloodGroup', v)}
              placeholder="O+"
            />
            <Input
              label="Aadhaar Number"
              value={form.aadhaar || ''}
              onChangeText={(v) => updateField('aadhaar', v)}
              keyboardType="number-pad"
            />
            <Input
              label="PAN Number"
              value={form.pan || ''}
              onChangeText={(v) => updateField('pan', v.toUpperCase())}
              autoCapitalize="characters"
            />
          </Card>
        ) : null}

        {activeStep === 1 ? (
          <Card style={styles.stepCard}>
            <Text style={styles.cardHeading}>Bank & Statutory Details</Text>
            <TouchableOpacity
              style={styles.selectBox}
              onPress={() =>
                setSheetConfig({
                  title: 'Select Bank Name',
                  options: FACULTY_INDIAN_BANKS,
                  value: form.bankName,
                  onSelect: (o) => updateField('bankName', o.value === 'Other Bank' ? '' : o.value),
                })
              }
            >
              <Text style={styles.selectLabel}>Select Bank (Quick Pick)</Text>
              <View style={styles.selectInner}>
                <Text style={styles.selectVal}>{form.bankName || 'Choose Indian Bank'}</Text>
                <Ionicons name="chevron-down" size={18} color={colors.textSecondary} />
              </View>
            </TouchableOpacity>
            <Input label="Bank Name" value={form.bankName || ''} onChangeText={(v) => updateField('bankName', v)} />
            <Input
              label="Account Holder Name"
              value={form.accountHolder || ''}
              onChangeText={(v) => updateField('accountHolder', v)}
            />
            <Input
              label="Account Number"
              value={form.accountNumber || ''}
              onChangeText={(v) => updateField('accountNumber', v)}
              keyboardType="number-pad"
            />
            <Input
              label="Confirm Account Number"
              value={confirmAccountNumber}
              onChangeText={setConfirmAccountNumber}
              keyboardType="number-pad"
              error={
                confirmAccountNumber && form.accountNumber !== confirmAccountNumber
                  ? 'Account numbers do not match'
                  : undefined
              }
            />
            <Input
              label="IFSC Code"
              value={form.ifsc || ''}
              onChangeText={(v) => updateField('ifsc', v.toUpperCase())}
              autoCapitalize="characters"
              placeholder="SBIN0001234"
            />
            <Input label="Branch Name" value={form.branch || ''} onChangeText={(v) => updateField('branch', v)} />

            <TouchableOpacity
              style={styles.selectBox}
              onPress={() =>
                setSheetConfig({
                  title: 'Account Type',
                  options: ACCOUNT_TYPE_OPTIONS,
                  value: form.accountType,
                  onSelect: (o) => updateField('accountType', o.value),
                })
              }
            >
              <Text style={styles.selectLabel}>Account Type</Text>
              <View style={styles.selectInner}>
                <Text style={styles.selectVal}>{form.accountType || 'Salary Account'}</Text>
                <Ionicons name="chevron-down" size={18} color={colors.textSecondary} />
              </View>
            </TouchableOpacity>

            <Input
              label="PF / UAN Number (12 digits)"
              value={form.uanNumber || ''}
              onChangeText={(v) => updateField('uanNumber', v)}
              keyboardType="number-pad"
            />
          </Card>
        ) : null}

        {activeStep === 2 ? (
          <Card style={styles.stepCard}>
            <Text style={styles.cardHeading}>Residential Address</Text>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm, marginBottom: spacing.xs }}>
              <View style={{ flex: 1 }}>
                <Input
                  label="PIN Code"
                  value={form.pin || ''}
                  onChangeText={(v) => updateField('pin', v)}
                  keyboardType="number-pad"
                  maxLength={6}
                  placeholder="500072"
                />
              </View>
              <Button
                title="Lookup"
                onPress={handlePincodeLookup}
                loading={pinLoading}
                variant="secondary"
                size="md"
                style={{ marginBottom: spacing.md }}
              />
            </View>

            {pinAreas.length > 0 ? (
              <View style={{ marginBottom: spacing.md }}>
                <Text style={styles.helperLabel}>Suggested Locality Chips:</Text>
                <View style={styles.chipWrap}>
                  {pinAreas.map((area) => (
                    <TouchableOpacity
                      key={area}
                      style={styles.areaChip}
                      onPress={() => updateField('street', area)}
                    >
                      <Text style={styles.areaChipText}>{area}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            ) : null}

            <Input
              label="House / Flat No."
              value={form.houseNumber || ''}
              onChangeText={(v) => updateField('houseNumber', v)}
            />
            <Input
              label="Street / Locality"
              value={form.street || ''}
              onChangeText={(v) => updateField('street', v)}
            />
            <Input label="City / Town" value={form.city || ''} onChangeText={(v) => updateField('city', v)} />
            <Input label="District" value={form.district || ''} onChangeText={(v) => updateField('district', v)} />
            <Input label="State" value={form.state || ''} onChangeText={(v) => updateField('state', v)} />
            <Input label="Country" value={form.country || 'India'} onChangeText={(v) => updateField('country', v)} />
          </Card>
        ) : null}

        {activeStep === 3 ? (
          <Card style={styles.stepCard}>
            <View style={styles.sectionHeaderRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardHeading}>Work Experience</Text>
                <Text style={styles.helperLabel}>
                  Total Experience:{' '}
                  {(form.experience || [])
                    .reduce((sum, e) => sum + (Number(e.totalExp) || 0), 0)
                    .toFixed(1)}{' '}
                  Years
                </Text>
              </View>
              <Button
                title="+ Add"
                size="sm"
                variant="secondary"
                onPress={() => setExpModalOpen(true)}
              />
            </View>
            {(form.experience || []).length === 0 ? (
              <Text style={styles.emptyText}>No prior experience entries added yet.</Text>
            ) : (
              (form.experience || []).map((exp) => (
                <View key={exp.id} style={styles.itemCard}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemTitle}>{exp.institution}</Text>
                    <Text style={styles.itemSub}>
                      {exp.designation} • {exp.totalExp ? `${exp.totalExp} yrs` : `${exp.fromDate} - ${exp.toDate}`}
                    </Text>
                    {exp.subjectsTeached ? (
                      <Text style={styles.itemMeta}>Subjects: {exp.subjectsTeached}</Text>
                    ) : null}
                  </View>
                  <TouchableOpacity onPress={() => handleRemoveExperience(exp.id)} style={{ padding: 6 }}>
                    <Ionicons name="trash-outline" size={18} color={colors.danger} />
                  </TouchableOpacity>
                </View>
              ))
            )}
          </Card>
        ) : null}

        {activeStep === 4 ? (
          <Card style={styles.stepCard}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.cardHeading}>Documents & Certificates</Text>
              <Button
                title="+ Add"
                size="sm"
                variant="secondary"
                onPress={() => setDocModalOpen(true)}
              />
            </View>
            {(form.documents || []).length === 0 ? (
              <Text style={styles.emptyText}>Upload or register at least one identity or qualification document.</Text>
            ) : (
              (form.documents || []).map((doc) => (
                <View key={doc.id} style={styles.itemCard}>
                  <Ionicons name="document-text-outline" size={22} color={colors.primary} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemTitle} numberOfLines={1}>{doc.name}</Text>
                    <Text style={styles.itemSub}>
                      {doc.type} • {doc.format || 'PDF'} ({doc.size || 'File'})
                    </Text>
                    <View style={{ alignSelf: 'flex-start', marginTop: 4 }}>
                      <Badge text={doc.status || 'Uploaded'} variant={doc.status === 'Verified' ? 'success' : 'info'} />
                    </View>
                  </View>
                  <TouchableOpacity onPress={() => handleRemoveDocument(doc.id)} style={{ padding: 6 }}>
                    <Ionicons name="trash-outline" size={18} color={colors.danger} />
                  </TouchableOpacity>
                </View>
              ))
            )}
          </Card>
        ) : null}

        {activeStep === 5 ? (
          <Card style={styles.stepCard}>
            <Text style={styles.cardHeading}>Emergency Contact & Final Review</Text>
            <Input
              label="Emergency Contact Name"
              value={form.emergencyContactName || ''}
              onChangeText={(v) => updateField('emergencyContactName', v)}
            />
            <Input
              label="Emergency Contact Mobile"
              value={form.emergencyContactMobile || ''}
              onChangeText={(v) => updateField('emergencyContactMobile', v)}
              keyboardType="phone-pad"
            />
            <Input
              label="Emergency Contact Relation"
              value={form.emergencyContactRelation || ''}
              onChangeText={(v) => updateField('emergencyContactRelation', v)}
              placeholder="e.g. Spouse, Parent, Sibling"
            />

            <View style={styles.reviewBox}>
              <Text style={styles.reviewRow}>Name: {form.firstName} {form.lastName}</Text>
              <Text style={styles.reviewRow}>Email / Mobile: {form.email} • {form.mobile}</Text>
              <Text style={styles.reviewRow}>Bank: {form.bankName || '--'} ({form.ifsc || '--'})</Text>
              <Text style={styles.reviewRow}>City / PIN: {form.city || '--'} - {form.pin || '--'}</Text>
              <Text style={styles.reviewRow}>Experience Entries: {(form.experience || []).length}</Text>
              <Text style={styles.reviewRow}>Documents Attached: {(form.documents || []).length}</Text>
            </View>

            <Button
              title="Submit Profile for Verification"
              onPress={handleSubmitProfile}
              loading={saving}
              variant="success"
              icon="checkmark-circle-outline"
              style={{ marginTop: spacing.md }}
            />
          </Card>
        ) : null}

        {/* Save Draft + Step Navigation */}
        <View style={styles.actionRow}>
          <Button
            title="Save Draft"
            onPress={handleSaveDraft}
            loading={saving}
            variant="outline"
            style={{ flex: 1 }}
          />
          {activeStep < STEPS.length - 1 ? (
            <Button
              title="Next Step"
              onPress={() => {
                if (activeStep === 1 && !validateBankStep()) return;
                setActiveStep((s) => Math.min(STEPS.length - 1, s + 1));
              }}
              style={{ flex: 1 }}
            />
          ) : null}
        </View>

        {/* Account & Session Quick Card */}
        <Card style={styles.footerCard}>
          <Text style={styles.cardHeading}>Account & Security</Text>
          <Button
            title="Settings & Password"
            variant="outline"
            icon="settings-outline"
            onPress={() => navigation?.navigate?.('FacultySettings')}
            style={{ marginBottom: spacing.sm }}
          />
          <Button
            title="Sign Out"
            variant="danger"
            icon="log-out-outline"
            onPress={handleSignOut}
          />
        </Card>
      </ScrollView>

      {sheetConfig ? (
        <SelectSheetModal
          visible
          title={sheetConfig.title}
          options={sheetConfig.options}
          selectedValue={sheetConfig.value}
          onSelect={sheetConfig.onSelect}
          onClose={() => setSheetConfig(null)}
          searchable={false}
        />
      ) : null}

      {/* Add Experience Modal */}
      <Modal visible={expModalOpen} transparent animationType="slide" onRequestClose={() => setExpModalOpen(false)}>
        <View style={styles.backdrop}>
          <SafeAreaView style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Add Work Experience</Text>
              <TouchableOpacity onPress={() => setExpModalOpen(false)} style={{ padding: 4 }}>
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={{ padding: spacing.md }}>
              <Input
                label="Institution / Organization"
                value={expDraft.institution}
                onChangeText={(v) => setExpDraft((p) => ({ ...p, institution: v }))}
              />
              <Input
                label="Designation"
                value={expDraft.designation}
                onChangeText={(v) => setExpDraft((p) => ({ ...p, designation: v }))}
              />
              <Input
                label="From Date (YYYY-MM-DD)"
                value={expDraft.fromDate}
                onChangeText={(v) => setExpDraft((p) => ({ ...p, fromDate: v }))}
                placeholder="2018-06-01"
              />
              <Input
                label="To Date (YYYY-MM-DD)"
                value={expDraft.toDate}
                onChangeText={(v) => setExpDraft((p) => ({ ...p, toDate: v }))}
                placeholder="2021-05-31"
              />
              <Input
                label="Subjects Taught"
                value={expDraft.subjectsTeached}
                onChangeText={(v) => setExpDraft((p) => ({ ...p, subjectsTeached: v }))}
              />
              <Input
                label="Total Years"
                value={expDraft.totalExp}
                onChangeText={(v) => setExpDraft((p) => ({ ...p, totalExp: v }))}
                keyboardType="numeric"
              />
              <Button title="Add Experience" onPress={handleAddExperience} />
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>

      {/* Add Document Modal */}
      <Modal visible={docModalOpen} transparent animationType="slide" onRequestClose={() => setDocModalOpen(false)}>
        <View style={styles.backdrop}>
          <SafeAreaView style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Register Document</Text>
              <TouchableOpacity onPress={() => setDocModalOpen(false)} style={{ padding: 4 }}>
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={{ padding: spacing.md }}>
              <TouchableOpacity
                style={styles.selectBox}
                onPress={() =>
                  setSheetConfig({
                    title: 'Document Category',
                    options: DOC_TYPE_OPTIONS,
                    value: docDraft.type,
                    onSelect: (o) => setDocDraft((p) => ({ ...p, type: o.value })),
                  })
                }
              >
                <Text style={styles.selectLabel}>Document Type</Text>
                <View style={styles.selectInner}>
                  <Text style={styles.selectVal}>{docDraft.type}</Text>
                  <Ionicons name="chevron-down" size={18} color={colors.textSecondary} />
                </View>
              </TouchableOpacity>
              <Input
                label="File Name"
                value={docDraft.name}
                onChangeText={(v) => setDocDraft((p) => ({ ...p, name: v }))}
                placeholder="e.g., PAN_Card_Sharma.pdf"
              />
              <Button title="Attach Document Record" onPress={handleAddDocument} />
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  container: { padding: spacing.md, paddingBottom: spacing.xxl },
  gateBanner: {
    borderColor: colors.warning,
    backgroundColor: colors.warningLight,
    marginBottom: spacing.md,
  },
  gateTitle: { ...typography.subtitle, fontSize: 14, color: colors.text },
  gateDesc: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  headerCard: { marginBottom: spacing.md },
  profileTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 22, fontWeight: '800', color: colors.white },
  fullName: { ...typography.title, color: colors.text },
  roleLine: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: 6 },
  progressWrap: { marginTop: spacing.md },
  progressLabelRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  progressLabel: { ...typography.caption, fontWeight: '600', color: colors.textSecondary },
  progressPct: { ...typography.caption, fontWeight: '700', color: colors.primary },
  progressTrack: {
    height: 8,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: colors.success, borderRadius: borderRadius.full },
  stepperGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  stepTile: {
    width: '48.6%',
    marginBottom: spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 10,
    borderRadius: borderRadius.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  stepTileActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  stepTileText: { ...typography.caption, fontWeight: '600', color: colors.text, flex: 1 },
  stepTileTextActive: { color: colors.white },
  stepCard: { marginBottom: spacing.md },
  cardHeading: { ...typography.subtitle, color: colors.text, marginBottom: spacing.md },
  selectBox: {
    marginBottom: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
  },
  selectLabel: { ...typography.caption, color: colors.textSecondary, marginBottom: 2 },
  selectInner: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  selectVal: { ...typography.body, fontWeight: '600', color: colors.text },
  helperLabel: { ...typography.caption, fontWeight: '600', color: colors.textSecondary, marginBottom: 6 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  areaChip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primaryLight,
  },
  areaChipText: { ...typography.caption, color: colors.primaryDark, fontWeight: '600' },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  itemTitle: { ...typography.body, fontWeight: '700', color: colors.text },
  itemSub: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  itemMeta: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  emptyText: { ...typography.caption, color: colors.textSecondary },
  reviewBox: {
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    gap: 6,
  },
  reviewRow: { ...typography.caption, color: colors.text, fontWeight: '500' },
  actionRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  footerCard: { marginBottom: spacing.md },
  backdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.5)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    maxHeight: '85%',
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  sheetTitle: { ...typography.title, color: colors.text },
  docLinkRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  docLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: borderRadius.sm,
  },
  docLinkText: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '700',
  },
});
