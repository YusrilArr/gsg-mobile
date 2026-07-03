import { Alert as RNAlert, Platform } from 'react-native';

function alertWeb(title, message, buttons) {
  const list = buttons && buttons.length > 0 ? buttons : [{ text: 'OK' }];
  const text = [title, message].filter(Boolean).join('\n\n');

  if (list.length === 1) {
    window.alert(text);
    list[0].onPress && list[0].onPress();
    return;
  }

  const cancelBtn = list.find(b => b.style === 'cancel');
  const confirmBtn = list.find(b => b !== cancelBtn) || list[list.length - 1];
  if (window.confirm(text)) {
    confirmBtn.onPress && confirmBtn.onPress();
  } else {
    cancelBtn && cancelBtn.onPress && cancelBtn.onPress();
  }
}

export const Alert = {
  alert(title, message, buttons, options) {
    if (Platform.OS === 'web') {
      return alertWeb(title, message, buttons);
    }
    return RNAlert.alert(title, message, buttons, options);
  },
};
