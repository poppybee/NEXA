// A stack of cards. Drag one sideways, or call fly(1 / -1). Fires "swipe" with { dir, txt }.
Component({
  properties: {
    list: { type: Array, value: [] }, index: { type: Number, value: 0 }, height: { type: Number, value: 200 },
    left: { type: String, value: '' }, right: { type: String, value: '' }, tap: { type: Boolean, value: false }, zh: { type: Boolean, value: false },
  },
  data: { front: [], back: {}, flying: 0 },
  observers: {
    'list, index'(list, index) {
      if (!list.length) return;
      const a = list[index % list.length], b = list[(index + 1) % list.length];
      // A new key makes a new card, which clears the drag position of the old one.
      this.setData({ front: [{ ...a, k: index }], back: b, flying: 0 });
    },
  },
  lifetimes: { detached() { clearTimeout(this.timer); } },
  methods: {
    fly(e) {
      const dir = typeof e === 'number' ? e : e.dir;
      if (this.busy || !this.data.front.length) return;
      this.busy = true;
      const { txt } = this.data.front[0];
      this.setData({ flying: dir });
      this.timer = setTimeout(() => { this.busy = false; this.triggerEvent('swipe', { dir, txt }); }, 260);
    },
    onTap() { if (this.data.tap) this.fly(1); },
  },
});
