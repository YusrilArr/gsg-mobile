import { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  ActivityIndicator, ScrollView, Modal,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../../services/api';
import { Alert } from '../../utils/alertPolyfill';
import { COLORS } from '../../constants/colors';

const HOURS = Array.from({ length: 15 }, (_, i) => `${String(i + 7).padStart(2, '0')}:00`); // 07:00 - 21:00

function toLocalDateStr(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getToday() {
  return toLocalDateStr(new Date());
}

function formatDate(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' });
}

function getNext7Days() {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return toLocalDateStr(d);
  });
}

function isSlotBlocked(hour, blocks) {
  return blocks.some(b => {
    const start = b.start_time?.slice(0, 5);
    const end = b.end_time?.slice(0, 5);
    return hour >= start && hour < end;
  });
}

function getSlotStatus(hour, bookings, blocks) {
  const booking = bookings.find(b => {
    const start = b.start_time?.slice(0, 5);
    const end = b.end_time?.slice(0, 5);
    return hour >= start && hour < end;
  });
  if (booking) return booking.status; // playing, confirmed, pending_payment
  if (isSlotBlocked(hour, blocks)) return 'blocked';
  return 'available';
}

function getAvailableDurations(hour, bookings, blocks) {
  const startH = parseInt(hour);
  const maxDuration = 21 - startH;
  const durations = [];
  for (let d = 1; d <= Math.min(3, maxDuration); d++) {
    let allFree = true;
    for (let h = startH; h < startH + d; h++) {
      const slotHour = `${String(h).padStart(2, '0')}:00`;
      if (getSlotStatus(slotHour, bookings, blocks) !== 'available') {
        allFree = false;
        break;
      }
    }
    if (allFree) durations.push(d);
    else break;
  }
  return durations;
}

export default function ScheduleScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const [courts, setCourts] = useState([]);
  const [selectedCourt, setSelectedCourt] = useState(null);
  const [selectedDate, setSelectedDate] = useState(getToday());
  const [schedule, setSchedule] = useState({ bookings: [], blocks: [] });
  const [loading, setLoading] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [durationModal, setDurationModal] = useState(false);
  const [availableDurations, setAvailableDurations] = useState([]);
  const dates = getNext7Days();

  useEffect(() => {
    api.get('/courts', false).then(data => {
      setCourts(data);
      if (data.length) setSelectedCourt(data[0]);
    }).catch(() => Alert.alert('Error', 'Gagal memuat data lapangan'));
  }, []);

  const fetchSchedule = useCallback(() => {
    if (!selectedCourt) return;
    setLoading(true);
    api.get(`/bookings/schedule?court_id=${selectedCourt.id}&date=${selectedDate}`, false)
      .then(data => setSchedule(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [selectedCourt, selectedDate]);

  useEffect(() => {
    fetchSchedule();
    const interval = setInterval(fetchSchedule, 10000); // polling tiap 10 detik
    return () => clearInterval(interval);
  }, [fetchSchedule]);

  function handleSlotPress(hour) {
    const status = getSlotStatus(hour, schedule.bookings, schedule.blocks);
    if (status !== 'available') return;
    const durations = getAvailableDurations(hour, schedule.bookings, schedule.blocks);
    setSelectedSlot(hour);
    setAvailableDurations(durations);
    setDurationModal(true);
  }

  function handleConfirmDuration(duration) {
    const endH = parseInt(selectedSlot) + duration;
    const endTime = `${String(endH).padStart(2, '0')}:00`;
    setDurationModal(false);
    navigation.navigate('Booking', {
      court: selectedCourt,
      date: selectedDate,
      startTime: selectedSlot,
      endTime,
    });
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Pilih Tanggal */}
      <View style={styles.rowContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipList}>
          {dates.map(date => (
            <TouchableOpacity
              key={date}
              style={[styles.dateChip, selectedDate === date && styles.dateChipActive]}
              onPress={() => setSelectedDate(date)}
            >
              <Text style={[styles.dateChipText, selectedDate === date && styles.dateChipTextActive]}>
                {formatDate(date)}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Pilih Court */}
      <View style={[styles.rowContainer, { marginTop: 1 }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipList}>
          {courts.map(court => (
            <TouchableOpacity
              key={court.id}
              style={[styles.courtChip, selectedCourt?.id === court.id && styles.courtChipActive]}
              onPress={() => setSelectedCourt(court)}
            >
              <Text style={[styles.courtChipText, selectedCourt?.id === court.id && styles.courtChipTextActive]}>
                {court.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Legenda */}
      <View style={styles.legend}>
        <LegendItem color={COLORS.availableBg} borderColor={COLORS.available} label="Tersedia" />
        <LegendItem color={COLORS.pending} label="Pending" />
        <LegendItem color={COLORS.confirmed} label="Terpesan" />
        <LegendItem color={COLORS.playing} label="Bermain" />
        <LegendItem color={COLORS.blocked} label="Diblokir" />
      </View>

      {/* Modal Pilih Durasi */}
      <Modal visible={durationModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Pilih Durasi</Text>
            <Text style={styles.modalSubtitle}>Mulai pukul {selectedSlot}</Text>
            {availableDurations.map(d => {
              const endH = parseInt(selectedSlot) + d;
              const endTime = `${String(endH).padStart(2, '0')}:00`;
              return (
                <TouchableOpacity key={d} style={styles.durationBtn} onPress={() => handleConfirmDuration(d)}>
                  <Text style={styles.durationBtnText}>{d} Jam</Text>
                  <Text style={styles.durationBtnSub}>{selectedSlot} – {endTime}</Text>
                </TouchableOpacity>
              );
            })}
            <TouchableOpacity style={styles.cancelBtn} onPress={() => setDurationModal(false)}>
              <Text style={styles.cancelBtnText}>Batal</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Grid Jadwal */}
      {loading && !schedule.bookings.length ? (
        <ActivityIndicator style={{ marginTop: 40 }} size="large" color={COLORS.primary} />
      ) : (
        <FlatList
          data={HOURS}
          keyExtractor={h => h}
          contentContainerStyle={{ padding: 12 }}
          renderItem={({ item: hour }) => {
            const status = getSlotStatus(hour, schedule.bookings, schedule.blocks);
            const SLOT_CFG = {
              available:       { bg: COLORS.availableBg, textColor: COLORS.available, borderWidth: 2, borderColor: COLORS.available, label: 'Tersedia — Tap untuk booking' },
              pending_payment: { bg: COLORS.pendingBg,    textColor: COLORS.pending,    label: 'Menunggu Pembayaran' },
              confirmed:       { bg: COLORS.confirmedBg,  textColor: COLORS.confirmed,  label: 'Sudah Dipesan' },
              playing:         { bg: COLORS.playingBg,    textColor: COLORS.playing,    label: 'Sedang Bermain' },
              blocked:         { bg: COLORS.blockedBg,    textColor: COLORS.blocked,    label: 'Diblokir' },
            };
            const cfg = SLOT_CFG[status] || SLOT_CFG.blocked;

            return (
              <TouchableOpacity
                style={[styles.slot, { backgroundColor: cfg.bg, borderWidth: cfg.borderWidth || 0, borderColor: cfg.borderColor || 'transparent' }]}
                onPress={() => handleSlotPress(hour)}
                disabled={status !== 'available'}
              >
                <Text style={[styles.slotTime, { color: cfg.textColor }]}>
                  {hour} – {`${String(parseInt(hour) + 1).padStart(2, '0')}:00`}
                </Text>
                <Text style={[styles.slotStatus, { color: cfg.textColor }]}>{cfg.label}</Text>
              </TouchableOpacity>
            );
          }}
        />
      )}
    </View>
  );
}

function LegendItem({ color, borderColor, label }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color, borderWidth: borderColor ? 1.5 : 0, borderColor: borderColor ?? 'transparent' }]} />
      <Text style={styles.legendText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  rowContainer: {
    backgroundColor: COLORS.surface, height: 50,
    justifyContent: 'center',
  },
  chipList: {
    alignItems: 'center', paddingHorizontal: 8,
  },
  dateChip: {
    paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20,
    backgroundColor: COLORS.surfaceAlt, marginRight: 8,
  },
  dateChipActive: { backgroundColor: COLORS.primary },
  dateChipText: { fontSize: 13, color: COLORS.textSecondary },
  dateChipTextActive: { color: COLORS.onPrimary, fontWeight: '600' },
  courtChip: {
    paddingHorizontal: 16, paddingVertical: 6, borderRadius: 20,
    backgroundColor: COLORS.surfaceAlt, marginRight: 8,
  },
  courtChipActive: { backgroundColor: COLORS.primaryDark },
  courtChipText: { fontSize: 13, color: COLORS.textSecondary },
  courtChipTextActive: { color: COLORS.onPrimary, fontWeight: '600' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', padding: 8, backgroundColor: COLORS.surface, marginTop: 1, gap: 8 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { fontSize: 11, color: COLORS.textSecondary },
  slot: {
    borderRadius: 8, padding: 12, marginBottom: 8,
  },
  slotTime: { fontWeight: '600', fontSize: 14 },
  slotStatus: { fontSize: 12, marginTop: 2, opacity: 0.9 },

  modalOverlay: { flex: 1, backgroundColor: COLORS.overlay, justifyContent: 'center', alignItems: 'center' },
  modalBox: { backgroundColor: COLORS.surface, borderRadius: 16, padding: 20, width: '80%', gap: 10 },
  modalTitle: { fontSize: 17, fontWeight: '700', color: COLORS.textPrimary, textAlign: 'center' },
  modalSubtitle: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center', marginBottom: 4 },
  durationBtn: {
    backgroundColor: COLORS.background, borderRadius: 10, borderWidth: 1.5, borderColor: COLORS.border,
    padding: 14, alignItems: 'center',
  },
  durationBtnText: { fontSize: 15, fontWeight: '700', color: COLORS.primary },
  durationBtnSub: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  cancelBtn: { paddingVertical: 10, alignItems: 'center' },
  cancelBtnText: { fontSize: 14, color: COLORS.textMuted },
});
