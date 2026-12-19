import { usePreferences } from '../services/preferences';

export default function Settings() {
    const { language, currency, t, updatePreferences } = usePreferences();

    return (
        <div className="fade-in">
            <div className="page-header"><h1 className="page-title">{t('Settings')}</h1></div>
            <div className="card" style={{ maxWidth: 560 }}>
                <div className="form-group">
                    <label className="form-label" htmlFor="language">{t('Language')}</label>
                    <select id="language" className="input" value={language} onChange={(event) => updatePreferences({ language: event.target.value })}>
                        <option value="en">{t('English')}</option>
                        <option value="ru">{t('Russian')}</option>
                    </select>
                </div>
                <div className="form-group">
                    <label className="form-label" htmlFor="currency">{t('Currency')}</label>
                    <select id="currency" className="input" value={currency} onChange={(event) => updatePreferences({ currency: event.target.value })}>
                        <option value="USD">USD — {t('US Dollar')}</option>
                        <option value="UZS">UZS — {t('Uzbekistani Som')}</option>
                        <option value="RUB">RUB — {t('Russian Ruble')}</option>
                        <option value="EUR">EUR — {t('Euro')}</option>
                    </select>
                    <p className="text-muted">{t('Amounts are formatted in the selected currency; no conversion is applied.')}</p>
                </div>
                <p className="text-muted">{t('Settings saved on this device.')}</p>
            </div>
        </div>
    );
}
