import React, { useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  RefreshControl, ActivityIndicator,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { getBaseUrl } from '../../constants/api';
import { Alert } from '../../utils/alertPolyfill';
import { COLORS } from '../../constants/colors';

const STATUS_CONFIG = {
  pending_payment: { label: 'Menunggu Bayar', bg: COLORS.pendingBg, text: COLORS.pending },
  confirmed:       { label: 'Terkonfirmasi',  bg: COLORS.confirmedBg, text: COLORS.confirmed },
  playing:         { label: 'Sedang Bermain', bg: COLORS.playingBg, text: COLORS.playing },
  completed:       { label: 'Selesai',        bg: COLORS.completedBg, text: COLORS.completed },
  cancelled:       { label: 'Dibatalkan',     bg: COLORS.cancelledBg, text: COLORS.cancelled },
  expired:         { label: 'Kedaluwarsa',    bg: COLORS.expiredBg, text: COLORS.expired },
};

function toLocalDateStr(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
const TODAY = toLocalDateStr(new Date());

function formatDate(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}

function formatRupiah(amount) {
  return 'Rp ' + Number(amount).toLocaleString('id-ID');
}

export default function AdminBookingsScreen() {
  const { token } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filterDate, setFilterDate] = useState(TODAY);
  const [filterStatus, setFilterStatus] = useState('');

  const fetchBookings = useCallback(async () => {
    try {
      let url = `${getBaseUrl()}/admin/bookings?date=${filterDate}`;
      if (filterStatus) url += `&status=${filterStatus}`;
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      setBookings(Array.isArray(data) ? data : []);
    } catch {
      setBookings([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token, filterDate, filterStatus]);

  useFocusEffect(useCallback(() => {
    setLoading(true);
    fetchBookings();
  }, [fetchBookings]));

  function handleVerify(booking) {
    Alert.alert(
      'Verifikasi Kedatangan',
      `Konfirmasi kedatangan ${booking.customer_name} untuk ${booking.court_name}?`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Verifikasi', onPress: async () => {
            try {
              const res = await fetch(`${getBaseUrl()}/admin/bookings/${booking.id}/verify`, {
                method: 'PATCH',
                headers: { Authorization: `Bearer ${token}` },
              });
              const data = await res.json();
              if (res.ok) {
                Alert.alert('Berhasil', data.message);
                fetchBookings();
              } else {
                Alert.alert('Gagal', data.message);
              }
            } catch {
              Alert.alert('Error', 'Gagal menghubungi server');
            }
          },
        },
      ]
    );
  }

  function changeDate(offset) {
    const d = new Date(filterDate + 'T00:00:00');
    d.setDate(d.getDate() + offset);
    setFilterDate(toLocalDateStr(d));
  }

  const statusFilters = ['', 'pending_payment', 'confirmed', 'playing', 'completed'];

  return (
    <View style={styles.container}>
      {/* Date Navigator */}
      <View style={styles.dateRow}>
        <TouchableOpacity onPress={() => changeDate(-1)} style={styles.arrowBtn}>
          <Ionicons name="chevron-back" size={20} color={COLORS.primary} />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setFilterDate(TODAY)}>
          <Text style={styles.dateText}>{formatDate(filterDate)}</Text>
          {filterDate === TODAY && <Text style={styles.todayBadge}>Hari ini</Text>}
        </TouchableOpacity>
        <TouchableOpacity onPress={() => changeDate(1)} style={styles.arrowBtn}>
          <Ionicons name="chevron-forward" size={20} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      {/* Status Filter */}
      <View style={styles.filterRow}>
        {statusFilters.map(s => {
          const label = s === '' ? 'Semua' : (STATUS_CONFIG[s]?.label ?? s);
          const active = filterStatus === s;
          return (
            <TouchableOpacity
              key={s}
              style={[styles.filterChip, active && styles.filterChipActive]}
              onPress={() => setFilterStatus(s)}
            >
              <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={bookings}
          keyExtractor={item => String(item.id)}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchBookings(); }} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="receipt-outline" size={48} color={COLORS.surfaceAlt} />
              <Text style={styles.emptyText}>Tidak ada booking</Text>
            </View>
          }
          renderItem={({ item }) => {
            const cfg = STATUS_CONFIG[item.status] ?? { label: item.status, bg: COLORS.background, text: COLORS.textSecondary };
            return (
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <View>
                    <Text style={styles.customerName}>{item.customer_name}</Text>
                    <Text style={styles.customerEmail}>{item.email}</Text>
                  </View>
                  <View style={[styles.badge, { backgroundColor: cfg.bg }]}>
                    <Text style={[styles.badgeText, { color: cfg.text }]}>{cfg.label}</Text>
                  </View>
                </View>

                <View style={styles.cardBody}>
                  <DetailRow icon="grid-outline" text={item.court_name} />
                  <DetailRow icon="calendar-outline" text={formatDate(item.booking_date)} />
                  <DetailRow icon="time-outline" text={`${item.start_time.slice(0,5)} – ${item.end_time.slice(0,5)}`} />
                  <DetailRow icon="cash-outline" text={formatRupiah(item.total_price)} />
                  {item.is_member ? <DetailRow icon="star-outline" text="Member" /> : null}
                </View>

                {item.status === 'confirmed' && (
                  <TouchableOpacity style={styles.verifyBtn} onPress={() => handleVerify(item)}>
                    <Ionicons name="checkmark-circle-outline" size={18} color={COLORS.white} />
                    <Text style={styles.verifyBtnText}>Verifikasi Kedatangan</Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          }}
        />
      )}
    </View>
  );
}

function DetailRow({ icon, text }) {
  return (
    <View style={styles.detailRow}>
      <Ionicons name={icon} size={14} color={COLORS.textSecondary} style={{ marginRight: 6 }} />
      <Text style={styles.detailText}>{text}</Text>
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
  filterRow: {
    flexDirection: 'row', paddingHorizontal: 12, paddingVertical: 8,
    backgroundColor: COLORS.surface, gap: 6, flexWrap: 'wrap',
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  filterChip: {
    paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: 12, backgroundColor: COLORS.background,
  },
  filterChipActive: { backgroundColor: COLORS.primary },
  filterChipText: { fontSize: 12, color: COLORS.textSecondary },
  filterChipTextActive: { color: COLORS.onPrimary },
  list: { padding: 12, gap: 10, paddingBottom: 24 },
  empty: { alignItems: 'center', marginTop: 60, gap: 12 },
  emptyText: { color: COLORS.textMuted, fontSize: 15 },
  card: {
    backgroundColor: COLORS.surface, borderRadius: 10, padding: 14,
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 },
  customerName: { fontSize: 15, fontWeight: '600', color: COLORS.textPrimary },
  customerEmail: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  badgeText: { fontSize: 11, fontWeight: '600' },
  cardBody: { gap: 4, marginBottom: 10 },
  detailRow: { flexDirection: 'row', alignItems: 'center' },
  detailText: { fontSize: 13, color: COLORS.textSecondary },
  verifyBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: COLORS.available, borderRadius: 8, padding: 10, gap: 6,
  },
  verifyBtnText: { color: COLORS.white, fontWeight: '600', fontSize: 14 },
});
