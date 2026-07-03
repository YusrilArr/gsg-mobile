import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform, ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../services/api';
import { Alert } from '../../utils/alertPolyfill';
import { COLORS } from '../../constants/colors';

export default function RegisterScreen({ navigation }) {
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  function set(key, val) { setForm(prev => ({ ...prev, [key]: val })); }

  async function handleRegister() {
    if (!form.name || !form.email || !form.password) {
      return Alert.alert('Error', 'Nama, email, dan password wajib diisi');
    }
    if (form.password !== form.confirm) {
      return Alert.alert('Error', 'Konfirmasi password tidak cocok');
    }
    setLoading(true);
    try {
      await api.post('/auth/register', {
        name: form.name, email: form.email, phone: form.phone, password: form.password,
      }, false);
      Alert.alert('Berhasil', 'Akun berhasil dibuat, silakan login', [
        { text: 'OK', onPress: () => navigation.navigate('Login') },
      ]);
    } catch (err) {
      Alert.alert('Registrasi Gagal', err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.logo}>GSG SUKA</Text>
        <Text style={styles.title}>Buat Akun</Text>

        <TextInput style={styles.input} placeholder="Nama Lengkap" placeholderTextColor={COLORS.placeholder} value={form.name} onChangeText={v => set('name', v)} />
        <TextInput style={styles.input} placeholder="Email" placeholderTextColor={COLORS.placeholder} keyboardType="email-address" autoCapitalize="none" value={form.email} onChangeText={v => set('email', v)} />
        <TextInput style={styles.input} placeholder="No. HP (opsional)" placeholderTextColor={COLORS.placeholder} keyboardType="phone-pad" value={form.phone} onChangeText={v => set('phone', v)} />

        <View style={styles.inputWrap}>
          <TextInput
            style={styles.inputInner}
            placeholder="Password"
            placeholderTextColor={COLORS.placeholder}
            secureTextEntry={!showPassword}
            value={form.password}
            onChangeText={v => set('password', v)}
          />
          <TouchableOpacity onPress={() => setShowPassword(v => !v)} style={styles.eyeBtn}>
            <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={COLORS.placeholder} />
          </TouchableOpacity>
        </View>

        <View style={styles.inputWrap}>
          <TextInput
            style={styles.inputInner}
            placeholder="Konfirmasi Password"
            placeholderTextColor={COLORS.placeholder}
            secureTextEntry={!showConfirm}
            value={form.confirm}
            onChangeText={v => set('confirm', v)}
          />
          <TouchableOpacity onPress={() => setShowConfirm(v => !v)} style={styles.eyeBtn}>
            <Ionicons name={showConfirm ? 'eye-off-outline' : 'eye-outline'} size={20} color={COLORS.placeholder} />
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.btn} onPress={handleRegister} disabled={loading}>
          <Text style={styles.btnText}>{loading ? 'Memuat...' : 'Daftar'}</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.navigate('Login')}>
          <Text style={styles.link}>Sudah punya akun? <Text style={styles.linkBold}>Masuk</Text></Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: 'center', padding: 24, backgroundColor: COLORS.background },
  logo: { fontSize: 36, fontWeight: 'bold', color: COLORS.primary, textAlign: 'center', marginBottom: 8 },
  title: { fontSize: 22, fontWeight: '600', marginBottom: 20, color: COLORS.textPrimary },
  input: {
    borderWidth: 1, borderColor: COLORS.border, borderRadius: 8,
    padding: 12, marginBottom: 12, fontSize: 15, backgroundColor: COLORS.surface, color: COLORS.textPrimary,
  },
  inputWrap: {
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 1, borderColor: COLORS.border, borderRadius: 8,
    backgroundColor: COLORS.surface, marginBottom: 12,
  },
  inputInner: { flex: 1, padding: 12, fontSize: 15, color: COLORS.textPrimary },
  eyeBtn: { paddingHorizontal: 12, paddingVertical: 12 },
  btn: {
    backgroundColor: COLORS.primary, borderRadius: 8,
    padding: 14, alignItems: 'center', marginTop: 4, marginBottom: 16,
  },
  btnText: { color: COLORS.onPrimary, fontWeight: '600', fontSize: 15 },
  link: { textAlign: 'center', color: COLORS.textSecondary, fontSize: 14 },
  linkBold: { color: COLORS.primary, fontWeight: '600' },
});
