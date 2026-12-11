/**
 * الطبقة الأساسية: بيانات الأجبية، الإعدادات، مواضع القراءة، والمنطق النقي.
 * لا تستورد React ولا React Native ولا أي شيء خاص بمنصة، فتُلفّ كما هي في
 * واجهة موبايل أو ويب أو Electron.
 */
export * from './agpeya';
export * from './agpeya/presentation';
export * from './marks/offsets';
export * from './marks/store';
export * from './i18n/direction';
export * from './i18n/strings';
export * from './navigation';
export * from './reading/position';
export * from './reading/store';
export * from './settings/fontScale';
export * from './settings/store';
export * from './storage';
