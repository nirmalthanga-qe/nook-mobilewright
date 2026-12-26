/**
 * Dynamic Test Data Factory for Nook MobileWright tests.
 * Generates collision-free, run-scoped test entities so specs remain isolated
 * across parallel shards and repeated local runs.
 */

let seq = 0;

export function uniqueToken(prefix = 'MW'): string {
  seq += 1;
  const stamp = Date.now().toString(36).slice(-4).toUpperCase();
  return `${prefix}-${stamp}${seq}`;
}

export function formatDDMMYYYY(date: Date): string {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

export function futureDateDDMMYYYY(daysAhead: number): string {
  return formatDDMMYYYY(new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000));
}

export const TestDataFactory = {
  stickyNote(overrides?: Partial<{ title: string; body: string; updatedBody: string }>) {
    const tag = uniqueToken('STK');
    return {
      title: overrides?.title ?? `${tag} Groceries`,
      body: overrides?.body ?? `Milk, Eggs, Almonds (${tag})`,
      updatedBody: overrides?.updatedBody ?? `Milk, Boiled Eggs, Oats (${tag})`,
    };
  },

  journalEntry(overrides?: Partial<{ title: string; moodName: string }>) {
    const tag = uniqueToken('JRN');
    return {
      title: overrides?.title ?? `${tag} Daily Reflection`,
      moodName: overrides?.moodName ?? `Peaceful ${tag}`,
      body: [
        '## Morning Wins',
        `- [ ] Finish 40m walk (${tag})`,
        '• Drink 8 glasses water',
        '> Consistency beats intensity.',
        '---',
        'Quiet evening gratitude.',
      ].join('\n'),
      checkItemText: `Finish 40m walk (${tag})`,
      link: { title: `Docs ${tag}`, url: 'https://example.com/nook' },
    };
  },

  fitness() {
    const tag = uniqueToken('FIT');
    return {
      heightCm: '175',
      currentKg: '74.5',
      targetKg: '68.0',
      weightWorkout: `Incline Press ${tag}`,
      supplement: `Boiled Egg ${tag}`,
    };
  },

  task(label = 'Task') {
    const tag = uniqueToken('TSK');
    return {
      title: `${tag} ${label}`,
      details: `Automated verification details (${tag})`,
    };
  },

  documents() {
    const tag = uniqueToken('DOC');
    return {
      idCard: {
        idNumber: `DL-${tag}`,
        label: `Driver License ${tag}`,
        authority: 'RTO Chennai',
        holder: 'Nirmal',
        expiryDDMMYYYY: '31-12-2030',
      },
      insurance: {
        policyNumber: `POL-${tag}`,
        planName: `Health Shield ${tag}`,
        provider: 'HDFC Ergo',
        coveredAsset: 'Family',
        coverage: '10L',
        renewalDDMMYYYY: '15-08-2027',
      },
      banking: {
        bankName: 'HDFC',
        cardName: `Regalia ${tag}`,
        cardNumber: '4111222233334444',
        holderName: 'Nirmal',
        expiryMMYY: '12/29',
        cvv: '321',
      },
      customType: `Property ${tag}`,
      vaultAlbum: `Passports ${tag}`,
    };
  },

  travel() {
    const tag = uniqueToken('TRV');
    return {
      items: [
        `Passport ${tag}`,
        `Power Bank ${tag}`,
        `Toothbrush ${tag}`,
        `Hoodie ${tag}`,
        `Sneakers ${tag}`,
        `Sunglasses ${tag}`,
        `First Aid ${tag}`,
      ],
      category: `Trek ${tag}`,
      notes: `Flight AI-402 • Check-in 2 PM (${tag})`,
      place: `Ooty Garden ${tag}`,
      itineraryTitle: `Peak Sunrise ${tag}`,
    };
  },

  personalHub() {
    const tag = uniqueToken('HUB');
    return {
      whoAmIField: { key: `Blood ${tag}`, value: 'O+', category: 'Medical' },
      whoAmICategory: `Goals ${tag}`,
      favorite: { key: `Bike ${tag}`, value: `Honda CB350 ${tag}`, category: 'Places & Rides' },
      favoriteCategory: `Gadgets ${tag}`,
      contact: {
        firstName: 'Arjun',
        lastName: tag,
        phone: '+91 98765 11223',
        email: `arjun.${tag.toLowerCase()}@example.com`,
        birthday: '14-05-1995',
      },
      vehicle: {
        name: `Honda CB350 ${tag}`,
        plate: 'TN09AB1234',
        odometerKm: '12400',
        soonDate: futureDateDDMMYYYY(10),
        fuelTitle: `Full Tank ${tag}`,
        serviceTitle: `Oil Change ${tag}`,
      },
    };
  },

  unicodeBoundary() {
    const tag = uniqueToken('UNI');
    return {
      tamilTitle: `வணக்கம் ${tag}`,
      tamilBody: `தமிழ் குறிப்பு • 🔒✨ • ${'A'.repeat(120)}`,
    };
  },
};
