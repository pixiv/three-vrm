import { afterEach, describe, expect, it, vi } from 'vitest';
import { VRMExpression } from '../VRMExpression.js';
import { VRMExpressionManager } from '../VRMExpressionManager.js';

describe('VRMExpressionManager', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('unregisterExpression', () => {
    it('unregisters a registered expression', () => {
      const manager = new VRMExpressionManager();
      const aa = new VRMExpression('aa');
      const ih = new VRMExpression('ih');
      manager.registerExpression(aa);
      manager.registerExpression(ih);

      manager.unregisterExpression(aa);

      expect(manager.expressions).toEqual([ih]);
      expect(manager.getExpression('aa')).toBeNull();
      expect(manager.getExpression('ih')).toBe(ih);
    });

    it('does not touch other expressions if the given expression is not registered', () => {
      vi.spyOn(console, 'warn').mockImplementation(() => {});

      const manager = new VRMExpressionManager();
      const aa = new VRMExpression('aa');
      const ih = new VRMExpression('ih');
      manager.registerExpression(aa);
      manager.registerExpression(ih);

      manager.unregisterExpression(new VRMExpression('ih'));

      expect(console.warn).toHaveBeenCalledOnce();
      expect(manager.expressions).toEqual([aa, ih]);
      expect(manager.getExpression('ih')).toBe(ih);
    });
  });

  describe('update', () => {
    const cases = [
      ['blink', 'overrideBlink'],
      ['lookUp', 'overrideLookAt'],
      ['aa', 'overrideMouth'],
    ] as const;

    it.each(cases)('overrides %s by %s of another kind of expression', (name, override) => {
      const manager = new VRMExpressionManager();
      const happy = new VRMExpression('happy');
      const expression = new VRMExpression(name);
      manager.registerExpression(happy);
      manager.registerExpression(expression);

      happy.weight = 0.25;
      happy[override] = 'blend';

      const spy = vi.spyOn(expression, 'applyWeight');
      manager.update();

      expect(spy).toHaveBeenCalledWith({ multiplier: 0.75 });
    });

    it.each(cases)('does not override %s by %s of the same kind of expression', (name, override) => {
      const manager = new VRMExpressionManager();
      const expression = new VRMExpression(name);
      manager.registerExpression(expression);

      expression.weight = 1.0;
      expression[override] = 'block';

      const spy = vi.spyOn(expression, 'applyWeight');
      manager.update();

      expect(spy).toHaveBeenCalledWith({ multiplier: 1.0 });
    });
  });
});
