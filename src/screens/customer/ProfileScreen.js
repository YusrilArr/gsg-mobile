import { useState, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, Modal,
  TextInput, ScrollView, ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { getBaseUrl } from '../../constants/api';
import { Alert } from '../../utils/alertPolyfill';
import { COLORS } from '../../constants/colors';

function formatDate(dateStr) {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}

function getInitial(name) {
  return (name || '?').charAt(0).toUpperCase();
}

export default function ProfileScreen() {
  const { user, token, logout, updateUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  // Edit modal state
  const [editModal, setEditModal] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchProfile = useCallback(async () => {
    try {
      const res = await fetch(`${getBaseUrl()}/auth/profile`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) setProfile(data);
    } catch {
      // keep showing cached user if fetch fails
    } finally {
      setLoading(false);
    }
  }, [token]);

  useFocusEffect(useCallback(() => {
    fetchProfile();
  }, [fetchProfile]));

  function openEdit() {
    setEditName(profile?.name ?? user?.name ?? '');
    setEditPhone(profile?.phone ?? '');
    setEditModal(true);
  }

  async function handleSave() {
    if (!editName.trim()) {
      Alert.alert('Error', 'Nama tidak boleh kosong');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`${getBaseUrl()}/auth/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name: editName.trim(), phone: editPhone.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        setProfile(data.user);
        // sync user in context + AsyncStorage (name used in nav header, etc.)
        updateUser({ ...user, name: data.user.name });
        setEditModal(false);
      } else {
        Alert.alert('Gagal', data.message || 'Gagal menyimpan');
      }
    } catch {
      Alert.alert('Error', 'Gagal menghubungi server');
    } finally {
      setSaving(false);
    }
  }

  function handleLogout() {
    Alert.alert('Konfirmasi', 'Yakin ingin keluar?', [
      { text: 'Batal', style: 'cancel' },
      { text: 'Keluar', style: 'destructive', onPress: logout },
    ]);
  }

  const displayProfile = profile ?? user;
  const isMember = profile?.member_active === 1;
  const memberExpired = profile?.member_expiry && new Date(profile.member_expiry) < new Date();

  if (loading) {
    return (
      <View style={styles.centerBox}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Avatar & Name */}
      <View style={styles.avatarSection}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{getInitial(displayProfile?.name)}</Text>
        </View>
        <Text style={styles.displayName}>{displayProfile?.name}</Text>
        <Text style={styles.displayEmail}>{displayProfile?.email}</Text>
        {isMember && !memberExpired && (
          <View style={styles.memberBadge}>
            <Ionicons name="shield-checkmark" size={13} color={COLORS.available} />
            <Text style={styles.memberBadgeText}>Member Aktif</Text>
          </View>
        )}
      </View>

      {/* Info Card */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Informasi Pribadi</Text>

        <View style={styles.infoRow}>
          <View style={styles.infoIcon}>
            <Ionicons name="person-outline" size={16} color={COLORS.primary} />
          </View>
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>Nama Lengkap</Text>
            <Text style={styles.infoValue}>{displayProfile?.name || '-'}</Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.infoRow}>
          <View style={styles.infoIcon}>
            <Ionicons name="mail-outline" size={16} color={COLORS.primary} />
          </View>
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>Email</Text>
            <Text style={styles.infoValue}>{displayProfile?.email || '-'}</Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.infoRow}>
          <View style={styles.infoIcon}>
            <Ionicons name="call-outline" size={16} color={COLORS.primary} />
          </View>
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>No. Telepon</Text>
            <Text style={[styles.infoValue, !profile?.phone && styles.infoEmpty]}>
              {profile?.phone || 'Belum diisi'}
            </Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.infoRow}>
          <View style={styles.infoIcon}>
            <Ionicons name="calendar-outline" size={16} color={COLORS.primary} />
          </View>
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>Bergabung Sejak</Text>
            <Text style={styles.infoValue}>{formatDate(profile?.created_at)}</Text>
          </View>
        </View>
      </View>

      {/* Member Card */}
      <View style={[styles.card, isMember && !memberExpired ? styles.memberCard : styles.nonMemberCard]}>
        <View style={styles.memberCardHeader}>
          <Ionicons
            name={isMember && !memberExpired ? 'shield-checkmark' : 'shield-outline'}
            size={20}
            color={isMember && !memberExpired ? COLORS.available : COLORS.textMuted}
          />
          <Text style={[styles.memberCardTitle, isMember && !memberExpired && styles.memberCardTitleActive]}>
            {isMember && !memberExpired ? 'Member Aktif' : isMember && memberExpired ? 'Keanggotaan Expired' : 'Bukan Member'}
          </Text>
        </View>

        {isMember ? (
          <>
            <View style={styles.memberDetailRow}>
              <Text style={styles.memberDetailLabel}>Kode Member</Text>
              <Text style={styles.memberDetailValue}>{profile.member_code}</Text>
            </View>
            <View style={styles.memberDetailRow}>
              <Text style={styles.memberDetailLabel}>Berlaku Sejak</Text>
              <Text style={styles.memberDetailValue}>{formatDate(profile.member_since)}</Text>
            </View>
            <View style={styles.memberDetailRow}>
              <Text style={styles.memberDetailLabel}>Berlaku Sampai</Text>
              <Text style={[styles.memberDetailValue, memberExpired && { color: COLORS.cancelled }]}>
                {formatDate(profile.member_expiry)}
                {memberExpired && '  (Expired)'}
              </Text>
            </View>
            {!memberExpired && (
              <View style={styles.memberBenefitBox}>
                <Ionicons name="pricetag-outline" size={14} color={COLORS.available} />
                <Text style={styles.memberBenefitText}>
                  Anda mendapatkan harga khusus member untuk setiap booking
                </Text>
              </View>
            )}
          </>
        ) : (
          <Text style={styles.nonMemberDesc}>
            Hubungi admin untuk mendaftar sebagai member dan nikmati harga spesial.
          </Text>
        )}
      </View>

      {/* Edit Button */}
      <TouchableOpacity style={styles.editBtn} onPress={openEdit}>
        <Ionicons name="create-outline" size={18} color={COLORS.onPrimary} />
        <Text style={styles.editBtnText}>Edit Profil</Text>
      </TouchableOpacity>

      {/* Logout */}
      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <Ionicons name="log-out-outline" size={18} color={COLORS.cancelled} />
        <Text style={styles.logoutText}>Keluar</Text>
      </TouchableOpacity>

      {/* Edit Modal */}
      <Modal visible={editModal} animationType="slide" transparent>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalBox}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Edit Profil</Text>
                <TouchableOpacity onPress={() => setEditModal(false)}>
                  <Ionicons name="close" size={22} color={COLORS.textSecondary} />
                </TouchableOpacity>
              </View>

              <Text style={styles.fieldLabel}>Nama Lengkap</Text>
              <TextInput
                style={styles.textInput}
                value={editName}
                onChangeText={setEditName}
                placeholder="Nama lengkap"
                placeholderTextColor={COLORS.placeholder}
              />

              <Text style={[styles.fieldLabel, { marginTop: 14 }]}>No. Telepon</Text>
              <TextInput
                style={styles.textInput}
                value={editPhone}
                onChangeText={setEditPhone}
                placeholder="Contoh: 08123456789"
                placeholderTextColor={COLORS.placeholder}
                keyboardType="phone-pad"
              />

              <View style={styles.emailNote}>
                <Ionicons name="lock-closed-outline" size={13} color={COLORS.placeholder} />
                <Text style={styles.emailNoteText}>Email tidak dapat diubah</Text>
              </View>

              <TouchableOpacity
                style={[styles.saveBtn, saving && { opacity: 0.7 }]}
                onPress={handleSave}
                disabled={saving}
              >
                <Text style={styles.saveBtnText}>{saving ? 'Menyimpan...' : 'Simpan Perubahan'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: 16, paddingBottom: 40, gap: 12 },
  centerBox: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background },

  // Avatar
  avatarSection: { alignItems: 'center', paddingVertical: 24 },
  avatar: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: COLORS.primary, justifyContent: 'center', alignItems: 'center',
    marginBottom: 12,
  },
  avatarText: { fontSize: 32, fontWeight: '700', color: COLORS.onPrimary },
  displayName: { fontSize: 20, fontWeight: '700', color: COLORS.textPrimary },
  displayEmail: { fontSize: 14, color: COLORS.textSecondary, marginTop: 4 },
  memberBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: COLORS.availableBg, paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: 12, marginTop: 8,
  },
  memberBadgeText: { fontSize: 12, fontWeight: '600', color: COLORS.available },

  // Info Card
  card: {
    backgroundColor: COLORS.surface, borderRadius: 12, padding: 16,
    shadowColor: COLORS.black, shadowOpacity: 0.04, shadowRadius: 4, elevation: 2,
  },
  cardTitle: { fontSize: 13, fontWeight: '600', color: COLORS.primary, marginBottom: 14, textTransform: 'uppercase', letterSpacing: 0.5 },
  infoRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4 },
  infoIcon: {
    width: 32, height: 32, borderRadius: 8, backgroundColor: COLORS.surfaceAlt,
    justifyContent: 'center', alignItems: 'center', marginRight: 12,
  },
  infoContent: { flex: 1 },
  infoLabel: { fontSize: 11, color: COLORS.textMuted, marginBottom: 2 },
  infoValue: { fontSize: 14, fontWeight: '500', color: COLORS.textPrimary },
  infoEmpty: { color: COLORS.textMuted, fontStyle: 'italic' },
  divider: { height: 1, backgroundColor: COLORS.background, marginVertical: 6 },

  // Member Card
  memberCard: { borderLeftWidth: 3, borderLeftColor: COLORS.available },
  nonMemberCard: { borderLeftWidth: 3, borderLeftColor: COLORS.border },
  memberCardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  memberCardTitle: { fontSize: 15, fontWeight: '700', color: COLORS.textMuted },
  memberCardTitleActive: { color: COLORS.available },
  memberDetailRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  memberDetailLabel: { fontSize: 13, color: COLORS.textMuted },
  memberDetailValue: { fontSize: 13, fontWeight: '600', color: COLORS.textPrimary },
  memberBenefitBox: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 6,
    backgroundColor: COLORS.availableBg, borderRadius: 8, padding: 10, marginTop: 8,
  },
  memberBenefitText: { flex: 1, fontSize: 12, color: COLORS.available, lineHeight: 18 },
  nonMemberDesc: { fontSize: 13, color: COLORS.textMuted, lineHeight: 20, marginTop: 4 },

  // Buttons
  editBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    backgroundColor: COLORS.primary, borderRadius: 10, padding: 14,
  },
  editBtnText: { color: COLORS.onPrimary, fontWeight: '600', fontSize: 15 },
  logoutBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    backgroundColor: COLORS.surface, borderRadius: 10, padding: 14,
    borderWidth: 1, borderColor: COLORS.cancelled,
  },
  logoutText: { color: COLORS.cancelled, fontWeight: '600', fontSize: 15 },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: COLORS.overlay, justifyContent: 'flex-end' },
  modalBox: {
    backgroundColor: COLORS.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20,
    padding: 20,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 18, fontWeight: '700', color: COLORS.textPrimary },
  fieldLabel: { fontSize: 13, fontWeight: '500', color: COLORS.textSecondary, marginBottom: 8 },
  textInput: {
    borderWidth: 1, borderColor: COLORS.border, borderRadius: 8,
    paddingHorizontal: 12, paddingVertical: 10,
    fontSize: 14, color: COLORS.textPrimary, backgroundColor: COLORS.surface,
  },
  emailNote: {
    flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 14,
  },
  emailNoteText: { fontSize: 12, color: COLORS.textMuted },
  saveBtn: {
    backgroundColor: COLORS.primary, borderRadius: 10, padding: 14,
    alignItems: 'center', marginTop: 16,
  },
  saveBtnText: { color: COLORS.onPrimary, fontWeight: '600', fontSize: 15 },
});
