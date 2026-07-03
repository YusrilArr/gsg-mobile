import React, { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  ActivityIndicator, RefreshControl, Modal, FlatList,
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

const STATUS_CONFIG = {
  pending_payment: { label: 'Menunggu Bayar', bg: COLORS.pendingBg, text: COLORS.pending },
  confirmed:       { label: 'Terkonfirmasi',  bg: COLORS.confirmedBg, text: COLORS.confirmed },
  playing:         { label: 'Sedang Bermain', bg: COLORS.playingBg, text: COLORS.playing },
  completed:       { label: 'Selesai',        bg: COLORS.completedBg, text: COLORS.completed },
  cancelled:       { label: 'Dibatalkan',     bg: COLORS.cancelledBg, text: COLORS.cancelled },
  expired:         { label: 'Kedaluwarsa',    bg: COLORS.expiredBg, text: COLORS.expired },
};

function formatDate(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

function formatDateShort(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}

function formatRupiah(amount) {
  return 'Rp ' + Number(amount || 0).toLocaleString('id-ID');
}

export default function AdminDashboardScreen() {
  const { token, user, logout } = useAuth();
  const [date, setDate] = useState(TODAY);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Modal state
  const [modalCourt, setModalCourt] = useState(null); // { id, name }
  const [courtBookings, setCourtBookings] = useState([]);
  const [modalLoading, setModalLoading] = useState(false);

  const fetchReport = useCallback(async () => {
    try {
      const res = await fetch(`${getBaseUrl()}/admin/report?date=${date}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setReport(data);
    } catch {
      setReport(null);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token, date]);

  useFocusEffect(useCallback(() => {
    setLoading(true);
    fetchReport();
  }, [fetchReport]));

  function changeDate(offset) {
    const d = new Date(date + 'T00:00:00');
    d.setDate(d.getDate() + offset);
    setDate(toLocalDateStr(d));
  }

  function handleLogout() {
    Alert.alert('Konfirmasi', 'Yakin ingin keluar?', [
      { text: 'Batal', style: 'cancel' },
      { text: 'Keluar', style: 'destructive', onPress: logout },
    ]);
  }

  async function handleCourtPress(court) {
    setModalCourt(court);
    setModalLoading(true);
    setCourtBookings([]);
    try {
      const res = await fetch(
        `${getBaseUrl()}/admin/bookings?date=${date}&court_id=${court.id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await res.json();
      setCourtBookings(Array.isArray(data) ? data : []);
    } catch {
      setCourtBookings([]);
    } finally {
      setModalLoading(false);
    }
  }

  const summary = report?.summary;

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchReport(); }} />}
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Halo, {user?.name}</Text>
          <Text style={styles.headerSub}>Admin GOR GSG</Text>
        </View>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
          <Ionicons name="log-out-outline" size={20} color={COLORS.cancelled} />
        </TouchableOpacity>
      </View>

      {/* Date Navigator */}
      <View style={styles.dateRow}>
        <TouchableOpacity onPress={() => changeDate(-1)} style={styles.arrowBtn}>
          <Ionicons name="chevron-back" size={20} color={COLORS.primary} />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setDate(TODAY)}>
          <Text style={styles.dateText}>{formatDate(date)}</Text>
          {date === TODAY && <Text style={styles.todayBadge}>Hari ini</Text>}
        </TouchableOpacity>
        <TouchableOpacity onPress={() => changeDate(1)} style={styles.arrowBtn}>
          <Ionicons name="chevron-forward" size={20} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 60 }} />
      ) : (
        <View style={styles.content}>
          <View style={styles.statsRow}>
            <StatCard
              icon="receipt-outline"
              iconColor={COLORS.primary}
              iconBg={COLORS.surfaceAlt}
              label="Total Booking"
              value={summary?.total_booking ?? 0}
            />
            <StatCard
              icon="checkmark-done-outline"
              iconColor={COLORS.available}
              iconBg={COLORS.availableBg}
              label="Selesai"
              value={summary?.total_selesai ?? 0}
            />
          </View>

          <View style={styles.revenueCard}>
            <View style={styles.revenueIcon}>
              <Ionicons name="cash-outline" size={28} color={COLORS.available} />
            </View>
            <View>
              <Text style={styles.revenueLabel}>Total Pendapatan</Text>
              <Text style={styles.revenueValue}>{formatRupiah(summary?.total_pendapatan)}</Text>
            </View>
          </View>

          <Text style={styles.sectionTitle}>Per Lapangan</Text>
          <Text style={styles.sectionHint}>Tap lapangan untuk lihat detail penyewa</Text>
          {report?.per_court?.length > 0 ? (
            report.per_court.map((court, i) => (
              <TouchableOpacity
                key={i}
                style={styles.courtRow}
                onPress={() => handleCourtPress(court)}
                activeOpacity={0.7}
              >
                <View style={styles.courtIcon}>
                  <Ionicons name="grid-outline" size={20} color={COLORS.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.courtName}>{court.name}</Text>
                  <Text style={styles.courtSub}>{court.jumlah} booking</Text>
                </View>
                <Text style={styles.courtRevenue}>{formatRupiah(court.pendapatan)}</Text>
                <Ionicons name="chevron-forward" size={16} color={COLORS.border} style={{ marginLeft: 4 }} />
              </TouchableOpacity>
            ))
          ) : (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>Tidak ada data untuk tanggal ini</Text>
            </View>
          )}
        </View>
      )}

      {/* Modal Detail Penyewa */}
      <Modal visible={!!modalCourt} animationType="slide" transparent onRequestClose={() => setModalCourt(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>{modalCourt?.name}</Text>
                <Text style={styles.modalSub}>{formatDateShort(date)}</Text>
              </View>
              <TouchableOpacity onPress={() => setModalCourt(null)} style={styles.closeBtn}>
                <Ionicons name="close" size={22} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            {modalLoading ? (
              <ActivityIndicator size="large" color={COLORS.primary} style={{ marginVertical: 40 }} />
            ) : courtBookings.length === 0 ? (
              <View style={styles.modalEmpty}>
                <Ionicons name="receipt-outline" size={40} color={COLORS.surfaceAlt} />
                <Text style={styles.modalEmptyText}>Tidak ada booking di lapangan ini</Text>
              </View>
            ) : (
              <FlatList
                data={courtBookings}
                keyExtractor={item => String(item.id)}
                style={styles.modalList}
                showsVerticalScrollIndicator={false}
                renderItem={({ item }) => {
                  const cfg = STATUS_CONFIG[item.status] ?? { label: item.status, bg: COLORS.background, text: COLORS.textSecondary };
                  return (
                    <View style={styles.bookingCard}>
                      <View style={styles.bookingCardTop}>
                        <View style={styles.avatarCircle}>
                          <Text style={styles.avatarText}>{item.customer_name?.[0]?.toUpperCase() ?? '?'}</Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.bookingName}>{item.customer_name}</Text>
                          <Text style={styles.bookingEmail}>{item.email}</Text>
                        </View>
                        <View style={[styles.badge, { backgroundColor: cfg.bg }]}>
                          <Text style={[styles.badgeText, { color: cfg.text }]}>{cfg.label}</Text>
                        </View>
                      </View>
                      <View style={styles.bookingCardBottom}>
                        <View style={styles.bookingDetail}>
                          <Ionicons name="time-outline" size={13} color={COLORS.textSecondary} />
                          <Text style={styles.bookingDetailText}>
                            {item.start_time?.slice(0, 5)} – {item.end_time?.slice(0, 5)}
                          </Text>
                        </View>
                        <View style={styles.bookingDetail}>
                          <Ionicons name="cash-outline" size={13} color={COLORS.textSecondary} />
                          <Text style={styles.bookingDetailText}>{formatRupiah(item.total_price)}</Text>
                        </View>
                        {item.is_member ? (
                          <View style={styles.bookingDetail}>
                            <Ionicons name="star-outline" size={13} color={COLORS.primary} />
                            <Text style={[styles.bookingDetailText, { color: COLORS.primary }]}>Member</Text>
                          </View>
                        ) : null}
                      </View>
                    </View>
                  );
                }}
              />
            )}
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

function StatCard({ icon, iconColor, iconBg, label, value }) {
  return (
    <View style={styles.statCard}>
      <View style={[styles.statIcon, { backgroundColor: iconBg }]}>
        <Ionicons name={icon} size={22} color={iconColor} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: COLORS.surface, padding: 16, borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  headerTitle: { fontSize: 16, fontWeight: '600', color: COLORS.textPrimary },
  headerSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  logoutBtn: { padding: 8 },
  dateRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: COLORS.surface, paddingHorizontal: 16, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  arrowBtn: { padding: 4 },
  dateText: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary, textAlign: 'center' },
  todayBadge: { fontSize: 11, color: COLORS.primary, textAlign: 'center', marginTop: 2 },
  content: { padding: 16, gap: 12, paddingBottom: 32 },
  statsRow: { flexDirection: 'row', gap: 12 },
  statCard: {
    flex: 1, backgroundColor: COLORS.surface, borderRadius: 10, padding: 16,
    alignItems: 'center', gap: 6,
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
  },
  statIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  statValue: { fontSize: 26, fontWeight: '700', color: COLORS.textPrimary },
  statLabel: { fontSize: 12, color: COLORS.textSecondary, textAlign: 'center' },
  revenueCard: {
    backgroundColor: COLORS.surface, borderRadius: 10, padding: 16, flexDirection: 'row',
    alignItems: 'center', gap: 16,
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
  },
  revenueIcon: {
    width: 52, height: 52, borderRadius: 26, backgroundColor: COLORS.availableBg,
    alignItems: 'center', justifyContent: 'center',
  },
  revenueLabel: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 4 },
  revenueValue: { fontSize: 22, fontWeight: '700', color: COLORS.available },
  sectionTitle: { fontSize: 15, fontWeight: '600', color: COLORS.textPrimary, marginTop: 4 },
  sectionHint: { fontSize: 12, color: COLORS.textMuted, marginTop: -8 },
  courtRow: {
    backgroundColor: COLORS.surface, borderRadius: 10, padding: 14, flexDirection: 'row',
    alignItems: 'center', gap: 12,
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 3, elevation: 1,
  },
  courtIcon: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.surfaceAlt,
    alignItems: 'center', justifyContent: 'center',
  },
  courtName: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
  courtSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  courtRevenue: { fontSize: 14, fontWeight: '600', color: COLORS.available },
  emptyBox: { backgroundColor: COLORS.surface, borderRadius: 10, padding: 24, alignItems: 'center' },
  emptyText: { color: COLORS.textMuted, fontSize: 14 },
  // Modal
  modalOverlay: { flex: 1, backgroundColor: COLORS.overlay, justifyContent: 'flex-end' },
  modalBox: {
    backgroundColor: COLORS.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20,
    paddingHorizontal: 16, paddingTop: 16, paddingBottom: 32, maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
    marginBottom: 16, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  modalTitle: { fontSize: 17, fontWeight: '700', color: COLORS.textPrimary },
  modalSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 3 },
  closeBtn: { padding: 4 },
  modalList: { flexGrow: 0 },
  modalEmpty: { alignItems: 'center', paddingVertical: 40, gap: 10 },
  modalEmptyText: { color: COLORS.textMuted, fontSize: 14 },
  bookingCard: {
    backgroundColor: COLORS.backgroundAlt, borderRadius: 10, padding: 12, marginBottom: 10,
    borderWidth: 1, borderColor: COLORS.border,
  },
  bookingCardTop: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  avatarCircle: {
    width: 36, height: 36, borderRadius: 18, backgroundColor: COLORS.surfaceAlt,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { fontSize: 15, fontWeight: '700', color: COLORS.primary },
  bookingName: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
  bookingEmail: { fontSize: 12, color: COLORS.textSecondary, marginTop: 1 },
  badge: { paddingHorizontal: 7, paddingVertical: 3, borderRadius: 8 },
  badgeText: { fontSize: 11, fontWeight: '600' },
  bookingCardBottom: { flexDirection: 'row', gap: 16, flexWrap: 'wrap' },
  bookingDetail: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  bookingDetailText: { fontSize: 12, color: COLORS.textSecondary },
});
