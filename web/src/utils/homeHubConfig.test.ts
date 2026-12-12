import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {
  HOME_HUB_TILES,
  MORE_SERVICES_CATALOG,
  getHeroGreeting,
  resolveAutoThemeByHour,
} from './homeHubConfig';

describe('homeHubConfig', () => {
  it('defines the 7 remaining unique tiles for the hub grid after removing storms and satellite', () => {
    assert.equal(HOME_HUB_TILES.length, 7);
    const ids = new Set(HOME_HUB_TILES.map((t) => t.id));
    assert.equal(ids.size, 7);

    const expectedOrder = [
      'live-weather',
      'weather-maps',
      'alerts',
      'rain-floods',
      'marine-wind',
      'heritage-calendar',
      'smart-monitoring',
    ];
    assert.deepEqual(
      HOME_HUB_TILES.map((t) => t.id),
      expectedOrder,
    );
  });

  it('routes every tile and service item to valid tabs and map layers', () => {
    for (const tile of HOME_HUB_TILES) {
      assert.ok(tile.titleAr.trim().length > 0);
      assert.ok(tile.titleEn.trim().length > 0);
      assert.ok(tile.targetTab);
      if (tile.targetTab === 'more') {
        assert.ok(tile.targetSubView, `tile ${tile.id} must define targetSubView`);
      }
      if (tile.id === 'weather-maps') {
        assert.equal(tile.targetTab, 'map');
      }
    }

    const moreIds = MORE_SERVICES_CATALOG.map((item) => item.id);
    for (const requiredId of [
      'satellite-imagery',
      'sea-state',
      'wind-speed-map',
      'weather-reports',
      'hadramout-stars-calendar',
      'about-app',
    ]) {
      assert.ok(moreIds.includes(requiredId), `Missing required More service: ${requiredId}`);
    }
  });

  it('resolves auto theme and localized greetings properly across hours', () => {
    assert.equal(resolveAutoThemeByHour(5), 'dark');
    assert.equal(resolveAutoThemeByHour(6), 'light');
    assert.equal(resolveAutoThemeByHour(14), 'light');
    assert.equal(resolveAutoThemeByHour(18), 'dark');
    assert.equal(resolveAutoThemeByHour(23), 'dark');

    assert.equal(getHeroGreeting(8, 'ar'), 'صباح الخير');
    assert.equal(getHeroGreeting(15, 'ar'), 'طاب يومك');
    assert.equal(getHeroGreeting(21, 'ar'), 'مساء الخير');
    assert.equal(getHeroGreeting(9, 'en'), 'Good Morning');
  });
});
