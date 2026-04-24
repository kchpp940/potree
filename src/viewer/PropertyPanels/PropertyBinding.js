

export class PropertyBinding {

	static bindSliderWithLabel(options) {
		const {
			panel,
			material,
			propertiesPanel,
			sliderId,
			labelId,
			propertyName,
			eventName,
			min,
			max,
			step,
			decimals = 2,
			customValueGetter,
			customValueSetter
		} = options;

		const slider = panel.find(`#${sliderId}`);
		const label = labelId ? panel.find(`#${labelId}`) : null;

		const getValue = customValueGetter || (() => material[propertyName]);
		const setValue = customValueSetter || ((value) => { material[propertyName] = value; });

		slider.slider({
			value: getValue(),
			min,
			max,
			step,
			slide: function (event, ui) { setValue(ui.value); }
		});

		const update = (e) => {
			const value = getValue();
			if (label) {
				label.html(value.toFixed(decimals));
			}
			slider.slider({ value });
		};

		if (eventName && propertiesPanel) {
			propertiesPanel.addVolatileListener(material, eventName, update);
		}

		update();
	}

	static bindSimpleSlider(options) {
		const {
			panel,
			material,
			sliderId,
			propertyName,
			min,
			max,
			step,
			customValueGetter,
			customValueSetter
		} = options;

		const slider = panel.find(`#${sliderId}`);
		const getValue = customValueGetter || (() => material[propertyName]);
		const setValue = customValueSetter || ((value) => { material[propertyName] = value; });

		slider.slider({
			value: getValue(),
			min,
			max,
			step,
			slide: (event, ui) => { setValue(ui.value); }
		});
	}

}
