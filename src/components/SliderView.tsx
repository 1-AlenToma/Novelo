import * as React from "react";
import { View, Text, Button, Icon, SliderView } from "react-native-short-style";
import useTimer from "../hooks/Timer";
import { PrimitiveObject } from "react-smart-state";


export default ({
  style,
  children,
  css,
  ifTrue,
  buttons,
  disableTimer,
  renderValue,
  disableValuePreview,
  ...props
}: any) => {
  const timer = useTimer(1000);
  const { locMem } = useFunc();
  const pressedTimer = useTimer(1000);
  const valueChange = useTimer(1000);
  const state = PrimitiveObject(props.value ?? 0);


  useEffect(() => {
    if (props.value !== state.value)
      valueChange(() => {
        state.value = props.value;
      });
  }, [props.value]);

  const change = locMem((v: any) => {
    if (Array.isArray(v))
      v = v[0]
    state.value = v;
    if (disableTimer) {
      props.onValueChange?.(v);
      return;
    }

    timer(() => props.onValueChange?.(v));
  }, props.onValueChange, disableTimer)

  const increase = locMem((isPress?: boolean) => {
    let step = props.step ?? 1;
    if (Math.min(state.value + step, props.maximumValue) <= props.maximumValue) {
      let v = Math.min(state.value + step, props.maximumValue)
      state.value = v;
      if (disableTimer)
        props.onValueChange?.(v)
      pressedTimer(() => {
        props.onValueChange?.(v) ?? props.onSlidingComplete?.(v);
      }, isPress ? 0 : undefined);
    }

  }, props.step, props.onValueChange, props.onSlidingComplete, props.maximumValue)

  const decrease = locMem((isPress?: boolean) => {
    let step = props.step ?? 1;
    if (Math.max(state.value - step, props.minimumValue) >= props.minimumValue) {
      let v = Math.max(state.value - step, props.minimumValue);
      state.value = v;
      if (disableTimer)
        props.onValueChange?.(v)
      pressedTimer(() => {
        props.onValueChange?.(v) ?? props.onSlidingComplete?.(v);
      }, isPress ? 0 : undefined);

    }
  }, props.step, props.onValueChange, props.onSlidingComplete, props.minimumValue);
  return (
    <View
      css={`clearwidth mah:40 row ali:center juc:space-between invert ${css}`} ifTrue={ifTrue}>
      <Button
        ifTrue={buttons === true}
        css="flex miw-40 maw:40 mal:10 invert he-40 sh-none"
        icon={locMem(<Icon
          name="minus-square"
          type="FontAwesome"
          css="fos-35 invert"
        />)}
        onPress={locMem(() => decrease(true), decrease)}
        whilePressed={decrease}>
      </Button>

      <View
        css="wi:35 he:20 pal:5 par:5 juc:center ali:center invert"
        ifTrue={renderValue == true}>
        <Text
          css="desc fos:10 tea:center">
          {state.value}
        </Text>
      </View>
      <View css={`flex invert`} style={locMem({ maxWidth: buttons ? "75%" : "90%" })}>
        {children}
        <SliderView
          onStartShouldSetResponder={locMem(() => false)}
          disableValuePreview={disableValuePreview === true}
          minimumTrackTintColor="#f17c7c"
          maximumTrackTintColor="#000000"
          step={1}
          enableButtons={false}
          {...props}
          containerStyle={locMem<any>({ maxWidth: "99%" })}
          value={state.value}
          onSlidingComplete={locMem((v) => props.onSlidingComplete?.(v[0]), props.onSlidingComplete)}
          onValueChange={change}
          style={style}
          css={css}
        />
      </View>

      <Button
        ifTrue={buttons === true}
        css="flex miw-40 maw:40 he-40 invert sh-none"
        icon={locMem(<Icon
          name="plus-square"
          type="FontAwesome"
          css="fos-35 invert"
        />)}
        onPress={locMem(() => increase(true), increase)}
        whilePressed={increase}>

      </Button>
    </View>
  );
};
