import React, { useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  RefreshControl, ActivityIndicator, Modal,
  ScrollView, TextInput, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { getBaseUrl } from '../../constants/api';
import { Alert } from '../../utils/alertPolyfill';
import { COLORS } from '../../constants/colors';

function toLocalDateStr(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
const TODAY = toLocalDateStr(new Date());

const HOURS = Array.from({ length: 15 }, (_, i) => {
  const h = String(i + 7).padStart(2, '0');
  return { start: `${h}:00:00`, end: `${String(i + 8).padStart(2, '0')}:00:00`, label: `${h}:00` };
});

function formatDate(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}

export default function AdminScheduleScreen() {
  const { token } = useAuth();
  const [courts, setCourts] = useState([]);
  const [blocks, setBlocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedDate, setSelectedDate] = useState(TODAY);
  const [selectedCourt, setSelectedCourt] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [detailModal, setDetailModal] = useState(false);
  const [selectedSlotInfo, setSelectedSlotInfo] = useState(null);
  const [addModal, setAddModal] = useState(false);
  const [selStart, setSelStart] = useState(null);
  const [selEnd, setSelEnd] = useState(null);
  const [saving, setSaving] = useState(false);

  // Price management
  const [priceModal, setPriceModal] = useState(false);
  const [editCourt, setEditCourt] = useState(null);
  const [editName, setEditName] = useState('');
  const [editPriceMember, setEditPriceMember] = useState('');
  const [editPriceNonMember, setEditPriceNonMember] = useState('');
  const [priceSaving, setPriceSaving] = useState(false);

  // GOR info management
  const [gorProfile, setGorProfile] = useState(null);
  const [infoModal, setInfoModal] = useState(false);
  const [infoName, setInfoName] = useState('');
  const [infoDescription, setInfoDescription] = useState('');
  const [infoAddress, setInfoAddress] = useState('');
  const [infoPhone, setInfoPhone] = useState('');
  const [infoHours, setInfoHours] = useState('');
  const [infoMapsUrl, setInfoMapsUrl] = useState('');
  const [infoSaving, setInfoSaving] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const fetches = [
        fetch(`${getBaseUrl()}/courts`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${getBaseUrl()}/admin/schedule-blocks?date=${selectedDate}${selectedCourt ? `&court_id=${selectedCourt}` : ''}`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ];
      if (selectedCourt) {
        fetches.push(fetch(`${getBaseUrl()}/admin/bookings?date=${selectedDate}&court_id=${selectedCourt}`, {
          headers: { Authorization: `Bearer ${token}` },
        }));
      }
      const results = await Promise.all(fetches);
      const courtsData = await results[0].json();
      const blocksData = await results[1].json();
      const bookingsData = results[2] ? await results[2].json() : [];
      const courtList = Array.isArray(courtsData) ? courtsData : [];
      setCourts(courtList);
      if (!selectedCourt && courtList.length > 0) setSelectedCourt(courtList[0].id);
      setBlocks(Array.isArray(blocksData) ? blocksData : []);
      setBookings(Array.isArray(bookingsData) ? bookingsData : []);
    } catch {
      setBlocks([]);
      setBookings([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token, selectedDate, selectedCourt]);

  useFocusEffect(useCallback(() => {
    fetchData();
  }, [fetchData]));

  const fetchGorProfile = useCallback(async () => {
    try {
      const res = await fetch(`${getBaseUrl()}/gor-profile`);
      setGorProfile(await res.json());
    } catch {
      // biarkan gorProfile null, kartu akan tampilkan placeholder
    }
  }, []);

  useFocusEffect(useCallback(() => {
    fetchGorProfile();
  }, [fetchGorProfile]));

  function changeDate(offset) {
    const d = new Date(selectedDate + 'T00:00:00');
    d.setDate(d.getDate() + offset);
    setSelectedDate(toLocalDateStr(d));
  }

  async function handleDelete(block) {
    Alert.alert(
      'Hapus Blokir',
      `Hapus blokir slot ${block.start_time.slice(0,5)}–${block.end_time.slice(0,5)} di ${block.court_name}?`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus', style: 'destructive', onPress: async () => {
            try {
              await fetch(`${getBaseUrl()}/admin/schedule-blocks/${block.id}`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${token}` },
              });
              fetchData();
            } catch {
              Alert.alert('Error', 'Gagal menghapus blokir');
            }
          },
        },
      ]
    );
  }

  async function handleAddBlock() {
    if (!selStart || !selEnd) {
      Alert.alert('Pilih Slot', 'Pilih jam mulai dan jam selesai');
      return;
    }
    if (selStart >= selEnd) {
      Alert.alert('Error', 'Jam mulai harus sebelum jam selesai');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`${getBaseUrl()}/admin/schedule-blocks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          court_id: selectedCourt,
          block_date: selectedDate,
          start_time: selStart,
          end_time: selEnd,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setAddModal(false);
        setSelStart(null);
        setSelEnd(null);
        fetchData();
      } else {
        Alert.alert('Gagal', data.message);
      }
    } catch {
      Alert.alert('Error', 'Gagal menghubungi server');
    } finally {
      setSaving(false);
    }
  }

  function formatRp(val) {
    return `Rp ${Number(val || 0).toLocaleString('id-ID')}`;
  }

  function openPriceModal(court) {
    setEditCourt(court);
    setEditName(court.name);
    setEditPriceMember(String(court.price_member ?? ''));
    setEditPriceNonMember(String(court.price_non_member ?? ''));
    setPriceModal(true);
  }

  async function handleSavePrice() {
    if (!editCourt) return;
    const pm = parseInt(editPriceMember, 10);
    const pnm = parseInt(editPriceNonMember, 10);
    if (!editName.trim() || isNaN(pm) || isNaN(pnm) || pm < 0 || pnm < 0) {
      Alert.alert('Error', 'Isi semua field dengan angka yang valid');
      return;
    }
    setPriceSaving(true);
    try {
      const res = await fetch(`${getBaseUrl()}/courts/${editCourt.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: editName.trim(),
          description: editCourt.description ?? null,
          price_member: pm,
          price_non_member: pnm,
          is_active: editCourt.is_active ?? 1,
        }),
      });
      if (res.ok) {
        setPriceModal(false);
        fetchData();
      } else {
        const data = await res.json();
        Alert.alert('Gagal', data.message || 'Gagal menyimpan harga');
      }
    } catch {
      Alert.alert('Error', 'Gagal menghubungi server');
    } finally {
      setPriceSaving(false);
    }
  }

  function openInfoModal() {
    if (!gorProfile) return;
    setInfoName(gorProfile.name || '');
    setInfoDescription(gorProfile.description || '');
    setInfoAddress(gorProfile.address || '');
    setInfoPhone(gorProfile.phone || '');
    setInfoHours(gorProfile.hours || '');
    setInfoMapsUrl(gorProfile.maps_url || '');
    setInfoModal(true);
  }

  async function handleSaveInfo() {
    if (!infoName.trim() || !infoAddress.trim() || !infoPhone.trim() || !infoMapsUrl.trim()) {
      Alert.alert('Error', 'Nama, alamat, no. HP, dan link Maps wajib diisi');
      return;
    }
    setInfoSaving(true);
    try {
      const res = await fetch(`${getBaseUrl()}/gor-profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: infoName.trim(),
          description: infoDescription.trim(),
          address: infoAddress.trim(),
          phone: infoPhone.trim(),
          hours: infoHours.trim(),
          maps_url: infoMapsUrl.trim(),
        }),
      });
      if (res.ok) {
        setInfoModal(false);
        fetchGorProfile();
      } else {
        const data = await res.json();
        Alert.alert('Gagal', data.message || 'Gagal menyimpan informasi');
      }
    } catch {
      Alert.alert('Error', 'Gagal menghubungi server');
    } finally {
      setInfoSaving(false);
    }
  }

  const SLOT_CFG = {
    available:       { bg: COLORS.availableBg, textColor: COLORS.available, borderWidth: 2, borderColor: COLORS.available, label: 'Tersedia' },
    pending_payment: { bg: COLORS.pendingBg, textColor: COLORS.pending, label: 'Menunggu Bayar' },
    confirmed:       { bg: COLORS.confirmedBg, textColor: COLORS.confirmed, label: 'Terkonfirmasi' },
    playing:         { bg: COLORS.playingBg, textColor: COLORS.playing, label: 'Bermain' },
    blocked:         { bg: COLORS.blockedBg, textColor: COLORS.blocked, label: 'Diblokir' },
  };

  function getSlotInfo(hourSlot) {
    const booking = bookings.find(b => {
      const bStart = b.start_time?.slice(0, 8);
      const bEnd = b.end_time?.slice(0, 8);
      return bStart <= hourSlot.start && bEnd > hourSlot.start;
    });
    if (booking) return { status: booking.status, booking };
    const blocked = blocks.some(b =>
      b.court_id === selectedCourt &&
      b.start_time <= hourSlot.start &&
      b.end_time >= hourSlot.end
    );
    if (blocked) return { status: 'blocked', booking: null };
    return { status: 'available', booking: null };
  }

  const filteredBlocks = blocks.filter(b => !selectedCourt || b.court_id === selectedCourt);

  return (
    <View style={styles.container}>
      {/* Date Navigator */}
      <View style={styles.dateRow}>
        <TouchableOpacity onPress={() => changeDate(-1)} style={styles.arrowBtn}>
          <Ionicons name="chevron-back" size={20} color={COLORS.primary} />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setSelectedDate(TODAY)}>
          <Text style={styles.dateText}>{formatDate(selectedDate)}</Text>
          {selectedDate === TODAY && <Text style={styles.todayBadge}>Hari ini</Text>}
        </TouchableOpacity>
        <TouchableOpacity onPress={() => changeDate(1)} style={styles.arrowBtn}>
          <Ionicons name="chevron-forward" size={20} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      {/* Court Selector */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.courtScroll}
        contentContainerStyle={styles.courtScrollContent}>
        {courts.map(c => (
          <TouchableOpacity
            key={c.id}
            style={[styles.courtChip, selectedCourt === c.id && styles.courtChipActive]}
            onPress={() => setSelectedCourt(c.id)}
          >
            <Text style={[styles.courtChipText, selectedCourt === c.id && styles.courtChipTextActive]}>
              {c.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {loading ? (
        <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 40 }} />
      ) : (
        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
          {/* Hour Grid */}
          <Text style={styles.sectionTitle}>Status Slot</Text>
          <View style={styles.grid}>
            {HOURS.map(h => {
              const { status, booking } = getSlotInfo(h);
              const cfg = SLOT_CFG[status] || SLOT_CFG.available;
              return (
                <TouchableOpacity
                  key={h.start}
                  style={[styles.hourCell, { backgroundColor: cfg.bg, borderWidth: cfg.borderWidth || 0, borderColor: cfg.borderColor || 'transparent' }]}
                  onPress={() => { setSelectedSlotInfo({ hour: h, status, booking, cfg }); setDetailModal(true); }}
                >
                  <Text style={[styles.hourText, { color: cfg.textColor }]}>{h.label}</Text>
                  <Text style={[styles.hourCellLabel, { color: cfg.textColor }]}>{cfg.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Block List */}
          <View style={styles.blockListHeader}>
            <Text style={styles.sectionTitle}>Daftar Blokir ({filteredBlocks.length})</Text>
            <TouchableOpacity style={styles.addBtn} onPress={() => setAddModal(true)}>
              <Ionicons name="add" size={18} color={COLORS.onPrimary} />
              <Text style={styles.addBtnText}>Blokir Slot</Text>
            </TouchableOpacity>
          </View>

          {filteredBlocks.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>Tidak ada slot yang diblokir</Text>
            </View>
          ) : (
            filteredBlocks.map(b => (
              <View key={b.id} style={styles.blockCard}>
                <View style={styles.blockLeft}>
                  <Ionicons name="ban-outline" size={20} color={COLORS.cancelled} style={{ marginRight: 10 }} />
                  <View>
                    <Text style={styles.blockCourtName}>{b.court_name}</Text>
                    <Text style={styles.blockTime}>
                      {b.start_time.slice(0,5)} – {b.end_time.slice(0,5)}
                    </Text>
                  </View>
                </View>
                <TouchableOpacity onPress={() => handleDelete(b)} style={styles.deleteBtn}>
                  <Ionicons name="trash-outline" size={18} color={COLORS.cancelled} />
                </TouchableOpacity>
              </View>
            ))
          )}

          {/* Court Price Section */}
          <View style={styles.blockListHeader}>
            <Text style={styles.sectionTitle}>Kelola Harga Lapangan</Text>
          </View>
          {courts.map(c => (
            <TouchableOpacity key={c.id} style={styles.priceCard} onPress={() => openPriceModal(c)}>
              <View style={{ flex: 1 }}>
                <Text style={styles.priceCourtName}>{c.name}</Text>
                <Text style={styles.priceInfo}>Member: {formatRp(c.price_member)}</Text>
                <Text style={styles.priceInfo}>Non-Member: {formatRp(c.price_non_member)}</Text>
              </View>
              <Ionicons name="pencil-outline" size={18} color={COLORS.primary} />
            </TouchableOpacity>
          ))}

          {/* GOR Info Section */}
          <View style={styles.blockListHeader}>
            <Text style={styles.sectionTitle}>Kelola Informasi</Text>
          </View>
          <TouchableOpacity style={styles.priceCard} onPress={openInfoModal}>
            <View style={{ flex: 1 }}>
              <Text style={styles.priceCourtName}>{gorProfile?.name ?? 'Memuat...'}</Text>
              <Text style={styles.priceInfo} numberOfLines={1}>{gorProfile?.address ?? ''}</Text>
              <Text style={styles.priceInfo}>{gorProfile?.phone ?? ''}</Text>
            </View>
            <Ionicons name="pencil-outline" size={18} color={COLORS.primary} />
          </TouchableOpacity>
        </ScrollView>
      )}

      {/* Slot Detail Modal */}
      <Modal visible={detailModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {selectedSlotInfo?.hour.label} – {selectedSlotInfo ? `${String(parseInt(selectedSlotInfo.hour.label) + 1).padStart(2, '0')}:00` : ''}
              </Text>
              <TouchableOpacity onPress={() => setDetailModal(false)}>
                <Ionicons name="close" size={22} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={[styles.statusBadge, { backgroundColor: selectedSlotInfo?.cfg.bg }]}>
              <Text style={[styles.statusBadgeText, { color: selectedSlotInfo?.cfg.textColor }]}>
                {selectedSlotInfo?.cfg.label}
              </Text>
            </View>

            {selectedSlotInfo?.booking ? (
              <View style={styles.detailRows}>
                <DetailRow label="Pelanggan" value={selectedSlotInfo.booking.customer_name} />
                <DetailRow label="Email" value={selectedSlotInfo.booking.email} />
                <DetailRow label="No. HP" value={selectedSlotInfo.booking.phone || '-'} />
                <DetailRow label="Waktu" value={`${selectedSlotInfo.booking.start_time?.slice(0,5)} – ${selectedSlotInfo.booking.end_time?.slice(0,5)}`} />
                <DetailRow label="Total" value={`Rp ${Number(selectedSlotInfo.booking.total_price).toLocaleString('id-ID')}`} />
                <DetailRow label="Member" value={selectedSlotInfo.booking.is_member ? 'Ya' : 'Tidak'} />
              </View>
            ) : (
              <Text style={styles.emptyText}>
                {selectedSlotInfo?.status === 'blocked' ? 'Slot ini diblokir oleh admin.' : 'Slot ini tersedia untuk booking.'}
              </Text>
            )}
          </View>
        </View>
      </Modal>

      {/* Add Block Modal */}
      <Modal visible={addModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Blokir Slot Baru</Text>
              <TouchableOpacity onPress={() => setAddModal(false)}>
                <Ionicons name="close" size={22} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalInfo}>
              {courts.find(c => c.id === selectedCourt)?.name ?? ''} · {formatDate(selectedDate)}
            </Text>

            <Text style={styles.fieldLabel}>Jam Mulai</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.timeScroll}>
              {HOURS.map(h => (
                <TouchableOpacity
                  key={h.start}
                  style={[styles.timeChip, selStart === h.start && styles.timeChipActive]}
                  onPress={() => { setSelStart(h.start); if (selEnd && h.start >= selEnd) setSelEnd(null); }}
                >
                  <Text style={[styles.timeChipText, selStart === h.start && styles.timeChipTextActive]}>
                    {h.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={[styles.fieldLabel, { marginTop: 12 }]}>Jam Selesai</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.timeScroll}>
              {HOURS.filter(h => !selStart || h.end > selStart).map(h => (
                <TouchableOpacity
                  key={h.end}
                  style={[styles.timeChip, selEnd === h.end && styles.timeChipActive]}
                  onPress={() => setSelEnd(h.end)}
                >
                  <Text style={[styles.timeChipText, selEnd === h.end && styles.timeChipTextActive]}>
                    {h.end.slice(0, 5)}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {selStart && selEnd && (
              <View style={styles.selSummary}>
                <Ionicons name="time-outline" size={16} color={COLORS.primary} />
                <Text style={styles.selSummaryText}>
                  {selStart.slice(0,5)} – {selEnd.slice(0,5)}
                </Text>
              </View>
            )}

            <TouchableOpacity
              style={[styles.saveBtn, saving && { opacity: 0.7 }]}
              onPress={handleAddBlock}
              disabled={saving}
            >
              <Text style={styles.saveBtnText}>{saving ? 'Menyimpan...' : 'Blokir Slot Ini'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Edit Price Modal */}
      <Modal visible={priceModal} animationType="slide" transparent>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalBox}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Kelola Harga</Text>
                <TouchableOpacity onPress={() => setPriceModal(false)}>
                  <Ionicons name="close" size={22} color={COLORS.textSecondary} />
                </TouchableOpacity>
              </View>

              <Text style={styles.fieldLabel}>Nama Lapangan</Text>
              <TextInput
                style={styles.textInput}
                value={editName}
                onChangeText={setEditName}
                placeholder="Nama lapangan"
                placeholderTextColor={COLORS.placeholder}
              />

              <Text style={[styles.fieldLabel, { marginTop: 14 }]}>Harga Member (Rp)</Text>
              <TextInput
                style={styles.textInput}
                value={editPriceMember}
                onChangeText={setEditPriceMember}
                keyboardType="numeric"
                placeholder="Contoh: 30000"
                placeholderTextColor={COLORS.placeholder}
              />

              <Text style={[styles.fieldLabel, { marginTop: 14 }]}>Harga Non-Member (Rp)</Text>
              <TextInput
                style={styles.textInput}
                value={editPriceNonMember}
                onChangeText={setEditPriceNonMember}
                keyboardType="numeric"
                placeholder="Contoh: 50000"
                placeholderTextColor={COLORS.placeholder}
              />

              <TouchableOpacity
                style={[styles.saveBtn, priceSaving && { opacity: 0.7 }]}
                onPress={handleSavePrice}
                disabled={priceSaving}
              >
                <Text style={styles.saveBtnText}>{priceSaving ? 'Menyimpan...' : 'Simpan Harga'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Edit GOR Info Modal */}
      <Modal visible={infoModal} animationType="slide" transparent>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalOverlay}>
            <ScrollView contentContainerStyle={styles.modalBox}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Kelola Informasi GOR</Text>
                <TouchableOpacity onPress={() => setInfoModal(false)}>
                  <Ionicons name="close" size={22} color={COLORS.textSecondary} />
                </TouchableOpacity>
              </View>

              <Text style={styles.fieldLabel}>Nama GOR</Text>
              <TextInput style={styles.textInput} value={infoName} onChangeText={setInfoName} placeholder="Nama GOR" placeholderTextColor={COLORS.placeholder} />

              <Text style={[styles.fieldLabel, { marginTop: 14 }]}>Deskripsi</Text>
              <TextInput
                style={[styles.textInput, styles.textInputMultiline]}
                value={infoDescription}
                onChangeText={setInfoDescription}
                placeholder="Deskripsi singkat"
                placeholderTextColor={COLORS.placeholder}
                multiline
              />

              <Text style={[styles.fieldLabel, { marginTop: 14 }]}>Alamat</Text>
              <TextInput
                style={[styles.textInput, styles.textInputMultiline]}
                value={infoAddress}
                onChangeText={setInfoAddress}
                placeholder="Alamat lengkap"
                placeholderTextColor={COLORS.placeholder}
                multiline
              />

              <Text style={[styles.fieldLabel, { marginTop: 14 }]}>No. HP</Text>
              <TextInput style={styles.textInput} value={infoPhone} onChangeText={setInfoPhone} placeholder="08xxxxxxxxxx" placeholderTextColor={COLORS.placeholder} keyboardType="phone-pad" />

              <Text style={[styles.fieldLabel, { marginTop: 14 }]}>Jam Operasional</Text>
              <TextInput style={styles.textInput} value={infoHours} onChangeText={setInfoHours} placeholder="Senin – Minggu, 07.00 – 22.00 WIB" placeholderTextColor={COLORS.placeholder} />

              <Text style={[styles.fieldLabel, { marginTop: 14 }]}>Link Google Maps</Text>
              <TextInput style={styles.textInput} value={infoMapsUrl} onChangeText={setInfoMapsUrl} placeholder="https://maps.google.com/..." placeholderTextColor={COLORS.placeholder} autoCapitalize="none" />

              <TouchableOpacity
                style={[styles.saveBtn, infoSaving && { opacity: 0.7 }]}
                onPress={handleSaveInfo}
                disabled={infoSaving}
              >
                <Text style={styles.saveBtnText}>{infoSaving ? 'Menyimpan...' : 'Simpan Informasi'}</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

function DetailRow({ label, value }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  dateRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: COLORS.surface, paddingHorizontal: 16, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  arrowBtn: { padding: 4 },
  dateText: { fontSize: 15, fontWeight: '600', color: COLORS.textPrimary, textAlign: 'center' },
  todayBadge: { fontSize: 11, color: COLORS.primary, textAlign: 'center', marginTop: 2 },
  courtScroll: { backgroundColor: COLORS.surface, borderBottomWidth: 1, borderBottomColor: COLORS.border, maxHeight: 52 },
  courtScrollContent: { padding: 10, gap: 8, alignItems: 'center' },
  courtChip: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20, backgroundColor: COLORS.background },
  courtChipActive: { backgroundColor: COLORS.primary },
  courtChipText: { fontSize: 13, color: COLORS.textSecondary, fontWeight: '500' },
  courtChipTextActive: { color: COLORS.onPrimary },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 12, paddingBottom: 32 },
  sectionTitle: { fontSize: 14, fontWeight: '600', color: COLORS.textSecondary },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  hourCell: {
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8,
    minWidth: 64, alignItems: 'center',
  },
  hourText: { fontSize: 13, fontWeight: '600' },
  hourCellLabel: { fontSize: 9, marginTop: 1 },
  statusBadge: { borderRadius: 8, paddingVertical: 6, paddingHorizontal: 14, alignSelf: 'flex-start', marginBottom: 12 },
  statusBadgeText: { fontSize: 13, fontWeight: '600' },
  detailRows: { gap: 10 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between' },
  detailLabel: { fontSize: 13, color: COLORS.textSecondary },
  detailValue: { fontSize: 13, color: COLORS.textPrimary, fontWeight: '500', flex: 1, textAlign: 'right' },
  blockListHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  addBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: COLORS.primary, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6,
  },
  addBtnText: { color: COLORS.onPrimary, fontSize: 13, fontWeight: '600' },
  emptyBox: { backgroundColor: COLORS.surface, borderRadius: 10, padding: 24, alignItems: 'center' },
  emptyText: { color: COLORS.textMuted, fontSize: 14 },
  blockCard: {
    backgroundColor: COLORS.surface, borderRadius: 10, padding: 14, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'space-between',
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 3, elevation: 1,
  },
  blockLeft: { flexDirection: 'row', alignItems: 'center' },
  blockCourtName: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
  blockTime: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  deleteBtn: { padding: 8 },
  // Modal
  modalOverlay: { flex: 1, backgroundColor: COLORS.overlay, justifyContent: 'flex-end' },
  modalBox: {
    backgroundColor: COLORS.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20,
    padding: 20,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  modalTitle: { fontSize: 18, fontWeight: '700', color: COLORS.textPrimary },
  modalInfo: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 16 },
  fieldLabel: { fontSize: 13, fontWeight: '500', color: COLORS.textSecondary, marginBottom: 8 },
  timeScroll: { maxHeight: 44 },
  timeChip: {
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8,
    backgroundColor: COLORS.background, marginRight: 6,
  },
  timeChipActive: { backgroundColor: COLORS.primary },
  timeChipText: { fontSize: 13, color: COLORS.textSecondary, fontWeight: '500' },
  timeChipTextActive: { color: COLORS.onPrimary },
  selSummary: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: COLORS.surfaceAlt, borderRadius: 8, padding: 10, marginTop: 12,
  },
  selSummaryText: { fontSize: 14, fontWeight: '600', color: COLORS.primary },
  saveBtn: {
    backgroundColor: COLORS.primary, borderRadius: 10, padding: 14,
    alignItems: 'center', marginTop: 16,
  },
  saveBtnText: { color: COLORS.onPrimary, fontWeight: '600', fontSize: 15 },
  // Price cards
  priceCard: {
    backgroundColor: COLORS.surface, borderRadius: 10, padding: 14, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'space-between',
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 3, elevation: 1,
  },
  priceCourtName: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary, marginBottom: 4 },
  priceInfo: { fontSize: 13, color: COLORS.textSecondary, marginTop: 1 },
  // Text input
  textInput: {
    borderWidth: 1, borderColor: COLORS.border, borderRadius: 8,
    paddingHorizontal: 12, paddingVertical: 10,
    fontSize: 14, color: COLORS.textPrimary, backgroundColor: COLORS.surface,
  },
  textInputMultiline: { minHeight: 70, textAlignVertical: 'top' },
});
