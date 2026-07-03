import React, { useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  RefreshControl, ActivityIndicator, Modal,
  TextInput, ScrollView,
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
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

function getMemberExpiry(expiresAt) {
  if (!expiresAt) return null;
  const exp = new Date(expiresAt);
  const now = new Date();
  const diff = Math.ceil((exp - now) / (1000 * 60 * 60 * 24));
  if (diff < 0) return { label: 'Kedaluwarsa', color: COLORS.cancelled };
  if (diff <= 30) return { label: `${diff} hari lagi`, color: COLORS.pending };
  return { label: formatDate(expiresAt), color: COLORS.available };
}

export default function AdminCustomersScreen() {
  const { token } = useAuth();
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [editModal, setEditModal] = useState(false);
  const [selected, setSelected] = useState(null);

  // Form state
  const [formName, setFormName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formIsMember, setFormIsMember] = useState(false);
  const [formMemberCode, setFormMemberCode] = useState('');
  const [formExpiresAt, setFormExpiresAt] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchCustomers = useCallback(async () => {
    try {
      const res = await fetch(`${getBaseUrl()}/admin/customers`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setCustomers(Array.isArray(data) ? data : []);
    } catch {
      setCustomers([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useFocusEffect(useCallback(() => {
    setLoading(true);
    fetchCustomers();
  }, [fetchCustomers]));

  function openEdit(customer) {
    setSelected(customer);
    setFormName(customer.name || '');
    setFormPhone(customer.phone || '');
    setFormIsMember(!!customer.is_member);
    setFormMemberCode(customer.member_code || '');
    setFormExpiresAt(customer.expires_at ? customer.expires_at.split('T')[0] : '');
    setEditModal(true);
  }

  async function handleSave() {
    if (!formName.trim()) {
      Alert.alert('Error', 'Nama tidak boleh kosong');
      return;
    }
    if (formIsMember && !formMemberCode.trim()) {
      Alert.alert('Error', 'Kode member tidak boleh kosong');
      return;
    }
    if (formIsMember && !formExpiresAt) {
      Alert.alert('Error', 'Tanggal kadaluarsa member wajib diisi');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`${getBaseUrl()}/admin/customers/${selected.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: formName,
          phone: formPhone,
          is_member: formIsMember,
          member_code: formMemberCode,
          expires_at: formExpiresAt || null,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setEditModal(false);
        fetchCustomers();
      } else {
        Alert.alert('Gagal', data.message);
      }
    } catch {
      Alert.alert('Error', 'Gagal menghubungi server');
    } finally {
      setSaving(false);
    }
  }

  const filtered = customers.filter(c =>
    c.name?.toLowerCase().includes(search.toLowerCase()) ||
    c.email?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <View style={styles.container}>
      {/* Search */}
      <View style={styles.searchRow}>
        <Ionicons name="search-outline" size={18} color={COLORS.placeholder} style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Cari nama atau email..."
          value={search}
          onChangeText={setSearch}
          placeholderTextColor={COLORS.placeholder}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Ionicons name="close-circle" size={18} color={COLORS.placeholder} />
          </TouchableOpacity>
        )}
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={item => String(item.id)}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchCustomers(); }} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="people-outline" size={48} color={COLORS.surfaceAlt} />
              <Text style={styles.emptyText}>Tidak ada pelanggan</Text>
            </View>
          }
          renderItem={({ item }) => {
            const expiry = getMemberExpiry(item.expires_at);
            return (
              <TouchableOpacity style={styles.card} onPress={() => openEdit(item)}>
                <View style={styles.cardLeft}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{item.name?.charAt(0)?.toUpperCase() ?? '?'}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={styles.nameRow}>
                      <Text style={styles.customerName}>{item.name}</Text>
                      {item.is_member ? (
                        <View style={styles.memberBadge}>
                          <Ionicons name="star" size={10} color={COLORS.pending} />
                          <Text style={styles.memberBadgeText}>Member</Text>
                        </View>
                      ) : null}
                    </View>
                    <Text style={styles.email}>{item.email}</Text>
                    {item.phone ? <Text style={styles.phone}>{item.phone}</Text> : null}
                    {item.is_member && expiry ? (
                      <Text style={[styles.expiryText, { color: expiry.color }]}>
                        Berakhir: {expiry.label}
                      </Text>
                    ) : null}
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={18} color={COLORS.surfaceAlt} />
              </TouchableOpacity>
            );
          }}
        />
      )}

      {/* Edit Modal */}
      <Modal visible={editModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Pelanggan</Text>
              <TouchableOpacity onPress={() => setEditModal(false)}>
                <Ionicons name="close" size={22} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              <FormField label="Nama" value={formName} onChangeText={setFormName} placeholder="Nama pelanggan" />
              <FormField label="Nomor HP" value={formPhone} onChangeText={setFormPhone} placeholder="Nomor HP" keyboardType="phone-pad" />

              {/* Toggle Member */}
              <View style={styles.toggleRow}>
                <Text style={styles.fieldLabel}>Status Member</Text>
                <TouchableOpacity
                  style={[styles.toggle, formIsMember && styles.toggleActive]}
                  onPress={() => setFormIsMember(v => !v)}
                >
                  <View style={[styles.toggleThumb, formIsMember && styles.toggleThumbActive]} />
                </TouchableOpacity>
              </View>

              {formIsMember && (
                <>
                  <FormField label="Kode Member" value={formMemberCode} onChangeText={setFormMemberCode} placeholder="Contoh: MBR-001" />
                  <FormField
                    label="Berlaku Sampai (YYYY-MM-DD)"
                    value={formExpiresAt}
                    onChangeText={setFormExpiresAt}
                    placeholder="2026-12-31"
                    keyboardType="numeric"
                  />
                </>
              )}

              <TouchableOpacity
                style={[styles.saveBtn, saving && { opacity: 0.7 }]}
                onPress={handleSave}
                disabled={saving}
              >
                <Text style={styles.saveBtnText}>{saving ? 'Menyimpan...' : 'Simpan Perubahan'}</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function FormField({ label, value, onChangeText, placeholder, keyboardType }) {
  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        style={styles.fieldInput}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={COLORS.placeholder}
        keyboardType={keyboardType}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  searchRow: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surface,
    margin: 12, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8,
    borderWidth: 1, borderColor: COLORS.border,
  },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.textPrimary },
  list: { paddingHorizontal: 12, gap: 8, paddingBottom: 24 },
  empty: { alignItems: 'center', marginTop: 60, gap: 12 },
  emptyText: { color: COLORS.textMuted, fontSize: 15 },
  card: {
    backgroundColor: COLORS.surface, borderRadius: 10, padding: 14, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'space-between',
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 3, elevation: 1,
  },
  cardLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  avatar: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: COLORS.surfaceAlt,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { fontSize: 18, fontWeight: '700', color: COLORS.primary },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  customerName: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
  memberBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 3,
    backgroundColor: COLORS.pendingBg, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6,
  },
  memberBadgeText: { fontSize: 10, fontWeight: '600', color: COLORS.pending },
  email: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  phone: { fontSize: 12, color: COLORS.textSecondary },
  expiryText: { fontSize: 11, marginTop: 2, fontWeight: '500' },
  // Modal
  modalOverlay: { flex: 1, backgroundColor: COLORS.overlay, justifyContent: 'flex-end' },
  modalBox: {
    backgroundColor: COLORS.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20,
    padding: 20, maxHeight: '90%',
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 18, fontWeight: '700', color: COLORS.textPrimary },
  fieldGroup: { marginBottom: 16 },
  fieldLabel: { fontSize: 13, fontWeight: '500', color: COLORS.textSecondary, marginBottom: 6, flex: 1 },
  fieldInput: {
    borderWidth: 1, borderColor: COLORS.border, borderRadius: 8, padding: 10,
    fontSize: 14, color: COLORS.textPrimary,
  },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  toggle: {
    width: 44, height: 24, borderRadius: 12, backgroundColor: COLORS.surfaceAlt,
    justifyContent: 'center', padding: 2,
  },
  toggleActive: { backgroundColor: COLORS.primary },
  toggleThumb: { width: 20, height: 20, borderRadius: 10, backgroundColor: COLORS.white },
  toggleThumbActive: { alignSelf: 'flex-end' },
  saveBtn: {
    backgroundColor: COLORS.primary, borderRadius: 10, padding: 14,
    alignItems: 'center', marginTop: 8, marginBottom: 8,
  },
  saveBtnText: { color: COLORS.onPrimary, fontWeight: '600', fontSize: 15 },
});
