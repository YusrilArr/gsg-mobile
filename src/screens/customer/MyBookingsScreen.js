import { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../../services/api';
import { COLORS } from '../../constants/colors';

const STATUS_CONFIG = {
  pending_payment: { label: 'Menunggu Pembayaran', color: COLORS.pending,   bg: COLORS.pendingBg },
  confirmed:       { label: 'Terkonfirmasi',       color: COLORS.confirmed, bg: COLORS.confirmedBg },
  playing:         { label: 'Sedang Bermain',       color: COLORS.playing,   bg: COLORS.playingBg },
  completed:       { label: 'Selesai',              color: COLORS.completed, bg: COLORS.completedBg },
  cancelled:       { label: 'Dibatalkan',           color: COLORS.cancelled, bg: COLORS.cancelledBg },
  expired:         { label: 'Kedaluwarsa',          color: COLORS.expired,   bg: COLORS.expiredBg },
};

function formatDate(dateStr) {
  return new Date(dateStr + 'T00:00:00').toLocaleDateString('id-ID', {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
  });
}

export default function MyBookingsScreen({ navigation }) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchBookings = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const data = await api.get('/bookings/my');
      setBookings(data);
    } catch (err) {
      // silent — tampilkan list kosong
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // reload tiap kali tab ini difokus (misal setelah booking baru)
  useFocusEffect(useCallback(() => { fetchBookings(); }, [fetchBookings]));

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <FlatList
      data={bookings}
      keyExtractor={item => String(item.id)}
      contentContainerStyle={bookings.length === 0 ? styles.emptyContainer : styles.list}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => fetchBookings(true)} />}
      ListEmptyComponent={
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyIcon}>📋</Text>
          <Text style={styles.emptyTitle}>Belum ada booking</Text>
          <Text style={styles.emptySubtitle}>Booking lapangan dari menu Jadwal</Text>
        </View>
      }
      renderItem={({ item }) => {
        const cfg = STATUS_CONFIG[item.status] || STATUS_CONFIG.expired;
        return (
          <TouchableOpacity
            style={styles.card}
            onPress={() => navigation.navigate('BookingDetail', { bookingId: item.id })}
          >
            <View style={styles.cardTop}>
              <Text style={styles.courtName}>{item.court_name}</Text>
              <View style={[styles.badge, { backgroundColor: cfg.bg }]}>
                <Text style={[styles.badgeText, { color: cfg.color }]}>{cfg.label}</Text>
              </View>
            </View>
            <Text style={styles.dateText}>{formatDate(item.booking_date)}</Text>
            <Text style={styles.timeText}>{item.start_time?.slice(0, 5)} – {item.end_time?.slice(0, 5)}</Text>
            <View style={styles.cardBottom}>
              <Text style={styles.priceText}>Rp {Number(item.total_price).toLocaleString('id-ID')}</Text>
              <Text style={styles.chevron}>›</Text>
            </View>
          </TouchableOpacity>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background },
  list: { padding: 12, backgroundColor: COLORS.background, flexGrow: 1 },
  emptyContainer: { flex: 1, backgroundColor: COLORS.background },
  emptyWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyTitle: { fontSize: 16, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 6 },
  emptySubtitle: { fontSize: 14, color: COLORS.textMuted, textAlign: 'center' },
  card: {
    backgroundColor: COLORS.surface, borderRadius: 12, padding: 16,
    marginBottom: 10, elevation: 1,
    shadowColor: COLORS.black, shadowOpacity: 0.05, shadowRadius: 3,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 },
  courtName: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary, flex: 1, marginRight: 8 },
  badge: { borderRadius: 12, paddingHorizontal: 10, paddingVertical: 3 },
  badgeText: { fontSize: 11, fontWeight: '600' },
  dateText: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 2 },
  timeText: { fontSize: 13, color: COLORS.textSecondary, fontWeight: '500' },
  cardBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
  priceText: { fontSize: 14, fontWeight: '700', color: COLORS.primary },
  chevron: { fontSize: 20, color: COLORS.textMuted },
});
