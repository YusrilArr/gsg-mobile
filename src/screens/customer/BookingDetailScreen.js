import { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../../services/api';
import { Alert } from '../../utils/alertPolyfill';
import { COLORS } from '../../constants/colors';

const STATUS_CONFIG = {
  pending_payment: { label: 'Menunggu Pembayaran', color: COLORS.pending,   bg: COLORS.pendingBg },
  confirmed:       { label: 'Terkonfirmasi',       color: COLORS.confirmed, bg: COLORS.confirmedBg },
  playing:         { label: 'Sedang Bermain',       color: COLORS.playing,   bg: COLORS.playingBg },
  completed:       { label: 'Selesai',              color: COLORS.completed, bg: COLORS.completedBg },
  cancelled:       { label: 'Dibatalkan',           color: COLORS.cancelled, bg: COLORS.cancelledBg },
  expired:         { label: 'Kedaluwarsa',          color: COLORS.expired,   bg: COLORS.expiredBg },
};

export default function BookingDetailScreen({ route, navigation }) {
  const { bookingId } = route.params;
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);

  useFocusEffect(useCallback(() => {
    api.get(`/bookings/${bookingId}`)
      .then(data => setBooking(data))
      .catch(() => Alert.alert('Error', 'Gagal memuat detail booking'))
      .finally(() => setLoading(false));
  }, [bookingId]));

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (!booking) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>Booking tidak ditemukan</Text>
      </View>
    );
  }

  const cfg = STATUS_CONFIG[booking.status] || STATUS_CONFIG.expired;
  const formattedDate = new Date(booking.booking_date + 'T00:00:00').toLocaleDateString('id-ID', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });
  const startTime = booking.start_time?.slice(0, 5);
  const endTime = booking.end_time?.slice(0, 5);

  const canPay = booking.status === 'pending_payment';

  return (
    <ScrollView style={styles.bg} contentContainerStyle={styles.scroll}>
      {/* Status badge */}
      <View style={styles.statusWrap}>
        <View style={[styles.statusBadge, { backgroundColor: cfg.bg }]}>
          <Text style={[styles.statusText, { color: cfg.color }]}>{cfg.label}</Text>
        </View>
      </View>

      {/* Detail Booking */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Detail Booking</Text>
        <Row label="No. Booking" value={`#${booking.id}`} />
        <Row label="Lapangan" value={booking.court_name} />
        <Row label="Tanggal" value={formattedDate} />
        <Row label="Waktu" value={`${startTime} – ${endTime}`} />
        <Row label="Status Pelanggan" value={booking.is_member ? 'Member' : 'Non-Member'} />
      </View>

      {/* Pembayaran */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Pembayaran</Text>
        <Row label="Metode" value={booking.payment_method || '-'} />
        <View style={styles.divider} />
        <Row label="Total" value={`Rp ${Number(booking.total_price).toLocaleString('id-ID')}`} bold />
      </View>

      {/* Tombol bayar jika masih pending */}
      {canPay && (
        <TouchableOpacity
          style={styles.payBtn}
          onPress={() => navigation.navigate('Payment', {
            bookingId: booking.id,
            totalPrice: booking.total_price,
            court: { id: booking.court_id, name: booking.court_name },
            date: booking.booking_date,
            startTime,
            endTime,
          })}
        >
          <Text style={styles.payBtnText}>Lanjutkan Pembayaran</Text>
        </TouchableOpacity>
      )}

      {booking.status === 'pending_payment' && (
        <Text style={styles.expireNote}>
          Booking akan otomatis dibatalkan jika tidak dibayar dalam 15 menit sejak dibuat.
        </Text>
      )}
    </ScrollView>
  );
}

function Row({ label, value, bold }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowValue, bold && styles.rowValueBold]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background },
  errorText: { color: COLORS.textSecondary, fontSize: 14 },
  bg: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: 16, paddingBottom: 40 },
  statusWrap: { alignItems: 'center', marginBottom: 16 },
  statusBadge: { borderRadius: 20, paddingHorizontal: 20, paddingVertical: 8 },
  statusText: { fontSize: 14, fontWeight: '700' },
  card: {
    backgroundColor: COLORS.surface, borderRadius: 12, padding: 16,
    marginBottom: 12, elevation: 1,
    shadowColor: COLORS.black, shadowOpacity: 0.05, shadowRadius: 3,
  },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: COLORS.textSecondary, marginBottom: 12, textTransform: 'uppercase', letterSpacing: 0.5 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  rowLabel: { fontSize: 14, color: COLORS.textSecondary },
  rowValue: { fontSize: 14, color: COLORS.textPrimary, fontWeight: '500', flex: 1, textAlign: 'right' },
  rowValueBold: { fontWeight: '700', color: COLORS.primary, fontSize: 15 },
  divider: { height: 1, backgroundColor: COLORS.border, marginVertical: 10 },
  payBtn: {
    backgroundColor: COLORS.primary, borderRadius: 10,
    paddingVertical: 15, alignItems: 'center', marginBottom: 12,
  },
  payBtnText: { color: COLORS.onPrimary, fontWeight: '700', fontSize: 15 },
  expireNote: { fontSize: 12, color: COLORS.textMuted, textAlign: 'center', lineHeight: 18 },
});
