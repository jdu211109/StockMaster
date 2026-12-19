import { useEffect, useState } from 'react';

const STORAGE_KEY = 'stockmaster_preferences';
const defaults = { language: 'en', currency: 'USD' };
const russian = {
    'Dashboard': 'Панель управления',
    'Products': 'Товары',
    'Transactions': 'Операции',
    'days': 'дней',
    'Replenishment': 'Пополнение запасов',
    'Setup': 'Справочники',
    'Users': 'Пользователи',
    'Settings': 'Настройки',
    'Sign Out': 'Выйти',
    'Total Products': 'Всего товаров',
    'Stock Value (cost)': 'Стоимость запасов',
    'Low Stock': 'Мало на складе',
    'Recent Transactions': 'Последние операции',
    'All products are in sufficient quantity': 'Остаток всех товаров достаточный',
    'Stock Movement': 'Движение запасов',
    'All locations': 'Все склады',
    '7 days': '7 дней',
    '30 days': '30 дней',
    '90 days': '90 дней',
    'Categories': 'Категории',
    'Category': 'Категория',
    'Supplier': 'Поставщик',
    'Location': 'Склад',
    'Suppliers': 'Поставщики',
    'Locations': 'Склады',
    'Locations, Categories & Suppliers': 'Склады, категории и поставщики',
    'Users & Roles': 'Пользователи и роли',
    'Add': 'Добавить',
    'Add user': 'Добавить пользователя',
    'Full name': 'Имя и фамилия',
    'Temporary password': 'Временный пароль',
    'Role': 'Роль',
    'Status': 'Статус',
    'Active': 'Активен',
    'Disabled': 'Отключён',
    'Admin': 'Администратор',
    'Manager': 'Менеджер',
    'Staff': 'Сотрудник',
    'Name': 'Название',
    'Description': 'Описание',
    'Contact': 'Контакт',
    'Contact person': 'Контактное лицо',
    'Email': 'Электронная почта',
    'Phone': 'Телефон',
    'Address': 'Адрес',
    'Type': 'Тип',
    'Warehouse': 'Склад',
    'Store': 'Магазин',
    'Items': 'Единиц товара',
    'Actions': 'Действия',
    'Edit': 'Изменить',
    'Delete': 'Удалить',
    'Cancel': 'Отмена',
    'Save': 'Сохранить',
    'Create': 'Создать',
    'Saving...': 'Сохранение...',
    'No records yet': 'Записей пока нет',
    'Add Product': 'Добавить товар',
    'Export CSV': 'Экспорт CSV',
    'Import CSV': 'Импорт CSV',
    'Search products...': 'Поиск товаров...',
    'Product name': 'Название товара',
    'Product description (optional)': 'Описание товара (необязательно)',
    'Edit Product': 'Изменить товар',
    'Delete Product?': 'Удалить товар?',
    'Are you sure you want to delete': 'Вы уверены, что хотите удалить',
    'This action cannot be undone.': 'Это действие нельзя отменить.',
    'SKU': 'Артикул',
    'Price': 'Цена',
    'Cost': 'Себестоимость',
    'Stock': 'Остаток',
    'No products found': 'Товары не найдены',
    'No transactions': 'Операций пока нет',
    'New Transaction': 'Новая операция',
    'Stock In / Stock Out': 'Приёмка / списание',
    'Stock In': 'Приёмка',
    'Stock Out': 'Списание',
    'Quantity': 'Количество',
    'Reference': 'Документ',
    'Notes': 'Примечание',
    'Date': 'Дата',
    'Product': 'Товар',
    'On hand': 'В наличии',
    'Reorder point': 'Порог запаса',
    'Suggested qty': 'Рекомендуемое количество',
    'Save levels': 'Сохранить пороги',
    'Receive': 'Принять',
    'No products need replenishment.': 'Пополнение не требуется.',
    'Transaction Type': 'Тип операции',
    'Reference (invoice, receipt, etc.)': 'Документ (счёт, накладная и т. п.)',
    'Document number': 'Номер документа',
    'Additional information': 'Дополнительная информация',
    'Language': 'Язык',
    'Currency': 'Валюта',
    'English': 'Английский',
    'Russian': 'Русский',
    'Settings saved on this device.': 'Настройки сохранены на этом устройстве.',
    'Incorrect email or password': 'Неверная почта или пароль',
    'Sign In': 'Войти',
    'Password': 'Пароль',
    'Signing in...': 'Вход...',
    'Inventory Management': 'Управление запасами',
    'All Transactions': 'Все операции',
    'Select product': 'Выберите товар',
    'Initial Stock': 'Начальный остаток',
    'Stock on Hand': 'Текущий остаток',
    'Sale Price': 'Цена продажи',
    'Cost Price': 'Себестоимость',
    'Unit of Measure': 'Единица измерения',
    'No category': 'Без категории',
    'No supplier': 'Без поставщика',
    'Select location': 'Выберите склад',
    'Administrator': 'Администратор',
    'No users found': 'Пользователи не найдены',
    'Min. level': 'Минимальный остаток',
    'pcs': 'шт.',
    'Unit': 'Ед.',
    'Preview CSV import': 'Предпросмотр импорта CSV',
    'first five data rows': 'первые пять строк данных',
    'Import products': 'Импортировать товары',
    'Importing...': 'Импорт...',
    'No inventory records yet.': 'Запасов пока нет.',
    'Previous': 'Назад',
    'Next': 'Далее',
    'Page': 'Страница',
    'Add Category': 'Добавить категорию',
    'Edit Category': 'Изменить категорию',
    'Add Supplier': 'Добавить поставщика',
    'Edit Supplier': 'Изменить поставщика',
    'Add Location': 'Добавить склад',
    'Edit Location': 'Изменить склад',
    'Amounts are formatted in the selected currency; no conversion is applied.': 'Суммы отображаются в выбранной валюте без конвертации.',
    'US Dollar': 'Доллар США',
    'Uzbekistani Som': 'Узбекский сум',
    'Russian Ruble': 'Российский рубль',
    'Euro': 'Евро',
    'Delete confirmation': 'Удалить «{name}»?',
    'CSV contains no previewable rows.': 'В CSV нет строк для предварительного просмотра.',
};

function readPreferences() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return defaults;
    const [language, currency] = saved.split(':');
    return {
        language: language === 'ru' ? 'ru' : 'en',
        currency: ['USD', 'UZS', 'RUB', 'EUR'].includes(currency) ? currency : defaults.currency,
    };
}

export function usePreferences() {
    const [preferences, setPreferences] = useState(readPreferences);

    useEffect(() => {
        const sync = () => setPreferences(readPreferences());
        window.addEventListener('storage', sync);
        window.addEventListener('stockmaster-preferences-changed', sync);
        return () => {
            window.removeEventListener('storage', sync);
            window.removeEventListener('stockmaster-preferences-changed', sync);
        };
    }, []);

    const updatePreferences = (updates) => {
        const next = { ...readPreferences(), ...updates };
        localStorage.setItem(STORAGE_KEY, `${next.language}:${next.currency}`);
        setPreferences(next);
        window.dispatchEvent(new Event('stockmaster-preferences-changed'));
    };

    const t = (text) => preferences.language === 'ru' ? (russian[text] || text) : text;
    const formatCurrency = (value) => new Intl.NumberFormat(
        preferences.language === 'ru' ? 'ru-RU' : 'en-US',
        { style: 'currency', currency: preferences.currency, maximumFractionDigits: 2 },
    ).format(Number(value) || 0);

    return { ...preferences, t, formatCurrency, updatePreferences };
}
