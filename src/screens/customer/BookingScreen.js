import { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../services/api';
import { Alert } from '../../utils/alertPolyfill';
import { COLORS } from '../../constants/colors';

export default function BookingScreen({ route, navigation }) {
  const { court, date, startTime, endTime } = route.params;
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);

  const hours = (parseInt(endTime) - parseInt(startTime));
  const isMember = user?.is_member;

  async function handleBooking() {
    setLoading(true);
    try {
      const data = await api.post('/bookings', {
        court_id: court.id,
        booking_date: date,
        start_time: startTime,
        end_time: endTime,
      });
      navigation.navigate('Payment', {
        bookingId: data.bookingId,
        totalPrice: data.total_price,
        court,
        date,
        startTime,
        endTime,
      });
    } catch (err) {
      Alert.alert('Gagal', err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Konfirmasi Booking</Text>

        <Row label="Lapangan" value={court?.name ?? '-'} />
        <Row label="Tanggal" value={new Date(date + 'T00:00:00').toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} />
        <Row label="Waktu" value={`${startTime} – ${endTime} (${hours} jam)`} />
        <Row label="Status" value={isMember ? 'Member' : 'Non-Member'} />
        <Row
          label="Harga/jam"
          value={`Rp ${Number(isMember ? court.price_member : court.price_non_member).toLocaleString('id-ID')}`}
        />

        <View style={styles.divider} />
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.totalValue}>
            Rp {Number((isMember ? court.price_member : court.price_non_member) * hours).toLocaleString('id-ID')}
          </Text>
        </View>
      </View>

      <Text style={styles.note}>
        Slot akan terkunci setelah booking dibuat. Selesaikan pembayaran dalam 15 menit.
      </Text>

      <TouchableOpacity style={styles.btn} onPress={handleBooking} disabled={loading}>
        {loading ? <ActivityIndicator color={COLORS.onPrimary} /> : <Text style={styles.btnText}>Lanjut ke Pembayaran</Text>}
      </TouchableOpacity>
    </ScrollView>
  );
}

function Row({ label, value }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, backgroundColor: COLORS.background, flexGrow: 1 },
  card: { backgroundColor: COLORS.surface, borderRadius: 10, padding: 16, marginBottom: 12 },
  title: { fontSize: 17, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 16 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  rowLabel: { fontSize: 14, color: COLORS.textSecondary },
  rowValue: { fontSize: 14, color: COLORS.textPrimary, fontWeight: '500', flex: 1, textAlign: 'right' },
  divider: { height: 1, backgroundColor: COLORS.border, marginVertical: 12 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between' },
  totalLabel: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary },
  totalValue: { fontSize: 16, fontWeight: '700', color: COLORS.primary },
  note: { fontSize: 12, color: COLORS.textSecondary, textAlign: 'center', marginBottom: 16, lineHeight: 18 },
  btn: {
    backgroundColor: COLORS.primary, borderRadius: 8,
    padding: 16, alignItems: 'center',
  },
  btnText: { color: COLORS.onPrimary, fontWeight: '600', fontSize: 16 },
});
