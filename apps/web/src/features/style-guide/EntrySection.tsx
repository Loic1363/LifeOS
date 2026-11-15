import { AltArrowLeftIcon } from "@solar-icons/react/linear/alt-arrow-left";
import { AltArrowRightIcon } from "@solar-icons/react/linear/alt-arrow-right";
import { useState, type ReactElement } from "react";
import {
  AlertBanner,
  Button,
  ChipGroup,
  CounterRow,
  DateField,
  Icon,
  InlineNumberEdit,
  NamesField,
  PanelSection,
  PillButton,
  PillGroup,
  QuantityStepper,
  ScoreScale,
  SegmentedControl,
  SidePanel,
  StatusNote,
  TextArea,
  TextField,
  type ChipOption,
  type SegmentedOption,
} from "../../ui";
import { GuideGroup, GuideSection } from "./guide-layout";
import styles from "./style-guide.module.css";

type Answer = "yes" | "no";
type BeerSize = "500" | "330" | "250";

const ANSWER_OPTIONS: readonly SegmentedOption<Answer>[] = [
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
];

const KNOWN_PEOPLE = ["Romain", "Sarah", "Zoé", "Rosalie"];

const BEER_SIZES: readonly ChipOption<BeerSize>[] = [
  { value: "500", label: "50", accessibleLabel: "50 cl", count: 1 },
  { value: "330", label: "33", accessibleLabel: "33 cl" },
  { value: "250", label: "25 cl" },
];

const ignore = (): void => undefined;

function AnswerSample(): ReactElement {
  const [answer, setAnswer] = useState<Answer | null>("yes");
  return (
    <SegmentedControl
      options={ANSWER_OPTIONS}
      value={answer}
      label="Sample answer"
      size="large"
      stretch
      onChange={setAnswer}
      onClear={() => {
        setAnswer(null);
      }}
    />
  );
}

function PeopleSample(): ReactElement {
  const [people, setPeople] = useState("Romain, sa");
  return (
    <NamesField
      label="Sample people"
      placeholder="Names, separated by commas"
      value={people}
      known={KNOWN_PEOPLE}
      onChange={setPeople}
    />
  );
}

function SmallAnswerSample(): ReactElement {
  const [answer, setAnswer] = useState<Answer | null>(null);
  return (
    <SegmentedControl
      options={ANSWER_OPTIONS}
      value={answer}
      label="Sample small answer"
      onChange={setAnswer}
      onClear={() => {
        setAnswer(null);
      }}
    />
  );
}

function ScoreSamples(): ReactElement {
  const [mood, setMood] = useState<number | null>(2);
  const [energy, setEnergy] = useState<number | null>(null);
  return (
    <div className={styles["controlSample"]}>
      <ScoreScale
        label="Sample mood"
        min={1}
        max={5}
        value={mood}
        onChange={setMood}
      />
      <ScoreScale
        label="Sample energy"
        min={1}
        max={5}
        value={energy}
        onChange={setEnergy}
      />
    </div>
  );
}

function BeerTileSample(): ReactElement {
  const [quantity, setQuantity] = useState(3);
  const [size, setSize] = useState<BeerSize>("330");
  const [abv, setAbv] = useState("5");
  return (
    <CounterRow
      label="Sample beer"
      name="Beer"
      detail="1.49 L"
      density="tile"
      highlight="drinks"
      quantity={quantity}
      onDecrease={() => {
        setQuantity(Math.max(0, quantity - 1));
      }}
      onIncrease={() => {
        setQuantity(quantity + 1);
      }}
      extra={
        <CounterRow
          label="Sample beer 50 cl at 8.5 %"
          name="50 cl · 8.5 %"
          density="sub"
          quantity={1}
          onDecrease={ignore}
          onIncrease={ignore}
        />
      }
    >
      <ChipGroup
        options={BEER_SIZES}
        value={size}
        label="Sample beer size"
        onChange={setSize}
      />
      <InlineNumberEdit
        label="Sample beer ABV"
        value={abv}
        display={`${abv} %`}
        suffix="%"
        onCommit={setAbv}
      />
    </CounterRow>
  );
}

function DrinkTileSamples(): ReactElement {
  return (
    <div className={styles["tileGrid"]}>
      <CounterRow
        label="Sample water"
        name="Water"
        density="tile"
        quantity={0}
        onDecrease={ignore}
        onIncrease={ignore}
      >
        <ChipGroup
          options={[{ value: "250", label: "25 cl" }]}
          value="250"
          label="Sample water size"
          onChange={ignore}
        />
      </CounterRow>
      <CounterRow
        label="Sample coffee"
        name="Coffee"
        detail="4 cups"
        density="tile"
        highlight="drinks"
        quantity={4}
        onDecrease={ignore}
        onIncrease={ignore}
      />
      <BeerTileSample />
      <div className={styles["tileWithError"]}>
        <CounterRow
          label="Sample wine"
          name="Wine"
          density="tile"
          quantity={0}
          canIncrease={false}
          onDecrease={ignore}
          onIncrease={ignore}
        >
          <ChipGroup
            options={[{ value: "125", label: "12.5 cl" }]}
            value="125"
            label="Sample wine size"
            onChange={ignore}
          />
          <InlineNumberEdit
            label="Sample wine ABV"
            value=""
            display="– %"
            suffix="%"
            invalid
            onCommit={ignore}
          />
        </CounterRow>
        <p className={styles["sampleError"]}>Enter a number</p>
      </div>
    </div>
  );
}

function FieldSamples(): ReactElement {
  const [weight, setWeight] = useState("101.2");
  const [description, setDescription] = useState("");
  const [start, setStart] = useState("19:30");
  const [memo, setMemo] = useState("Late night, worth it.");
  const [day, setDay] = useState("2026-11-13");
  return (
    <div className={styles["fieldSamples"]}>
      <TextField
        label="Weight, display scale"
        value={weight}
        suffix="kg"
        width="weight"
        scale="display"
        inputMode="decimal"
        onChange={setWeight}
      />
      <TextField
        label="Weight, refused"
        value="500"
        suffix="kg"
        width="md"
        error="Too big: expected number to be <=300"
        onChange={ignore}
      />
      <TextField
        label="Description, roomy"
        value={description}
        scale="roomy"
        maxLength={120}
        counter={`${String(description.length)}/120`}
        hint="Add a description to save the outing"
        onChange={setDescription}
      />
      <TextField
        label="Start"
        type="time"
        scale="roomy"
        width="md"
        value={start}
        onChange={setStart}
      />
      <TextArea
        label="Memo"
        value={memo}
        maxLength={2000}
        counter={`${String(memo.length)}/2000`}
        onChange={setMemo}
      />
      <DateField
        label="Sample day"
        value={day}
        max="2026-11-13"
        onChange={setDay}
      />
    </div>
  );
}

function CardSamples(): ReactElement {
  return (
    <div className={styles["panelCanvas"]}>
      <PanelSection
        marker="body"
        title="Body"
        summary="Last weigh-in Thu · 101.2 kg"
      >
        <TextField
          label="Sample card weight"
          labelHidden
          value="101"
          suffix="kg"
          width="weight"
          scale="display"
          onChange={ignore}
        />
      </PanelSection>
      <PanelSection
        marker="social"
        title="Outings"
        summary="2 outings · Romain, Sarah"
      >
        <PeopleSample />
      </PanelSection>
      <PanelSection marker="neutral" title="Memo">
        <TextArea
          label="Sample card memo"
          value=""
          labelHidden
          placeholder="Anything worth remembering about today…"
          onChange={ignore}
        />
      </PanelSection>
    </div>
  );
}

function PanelSample(): ReactElement {
  const [open, setOpen] = useState(false);
  const close = (): void => {
    setOpen(false);
  };
  return (
    <>
      <Button
        onClick={() => {
          setOpen(true);
        }}
      >
        Open sample panel
      </Button>
      <SidePanel
        open={open}
        label="Sample panel"
        header={<StatusNote tone="success" text="Saved" indicator="dot" />}
        footer={
          <>
            <span className={styles["sampleNote"]}>
              Changes save automatically
            </span>
            <Button variant="primary" onClick={close}>
              Done
            </Button>
          </>
        }
        closeLabel="Close sample panel"
        onClose={close}
      >
        <div className={styles["panelCards"]}>
          <PanelSection
            marker="body"
            title="Body"
            summary="No earlier weigh-in"
          >
            <TextField
              label="Sample panel weight"
              labelHidden
              value="82.45"
              suffix="kg"
              width="weight"
              scale="display"
              onChange={ignore}
            />
          </PanelSection>
          <PanelSection marker="neutral" title="Memo">
            <TextArea
              label="Sample panel memo"
              value=""
              labelHidden
              onChange={ignore}
            />
          </PanelSection>
        </div>
      </SidePanel>
    </>
  );
}

export function EntrySection(): ReactElement {
  return (
    <GuideSection
      title="Entry controls"
      description="The controls of the daily entry panel and of the goals panel. Both panels are built from cards with a square, a title and a one-line summary. They sit over the page on wide screens and fill the screen below 768 px."
    >
      <GuideGroup label="PanelSection · card with square, title and summary, neutral card">
        <CardSamples />
      </GuideGroup>
      <GuideGroup label="Drink tiles · empty with one size, filled with the drinks tint, size pills and ABV in place, another ABV inside the tile, ABV refused">
        <DrinkTileSamples />
      </GuideGroup>
      <GuideGroup label="NamesField · names as plain text separated by commas, known names offered for the name being typed, without case or accents · with an error">
        <div className={styles["controlSample"]}>
          <PeopleSample />
        </div>
        <div className={styles["controlSample"]}>
          <NamesField
            label="Sample people, refused"
            value="Romain, Sarah"
            known={KNOWN_PEOPLE}
            error="At most 12 people on an outing"
            onChange={ignore}
          />
        </div>
      </GuideGroup>
      <GuideGroup label="ScoreScale · five large buttons, a chosen score clears when chosen again">
        <ScoreSamples />
      </GuideGroup>
      <GuideGroup label="SegmentedControl · large and stretched, small unanswered">
        <div className={styles["controlSample"]}>
          <AnswerSample />
        </div>
        <div className={styles["row"]}>
          <SmallAnswerSample />
        </div>
      </GuideGroup>
      <GuideGroup label="PillButton · joined day navigation, disabled next day">
        <div className={styles["row"]}>
          <PillGroup label="Sample day navigation">
            <PillButton
              label="Sample previous day"
              icon={<Icon glyph={AltArrowLeftIcon} />}
              onClick={ignore}
            />
            <PillButton label="Sample today" text="Today" onClick={ignore} />
            <PillButton
              label="Sample next day"
              icon={<Icon glyph={AltArrowRightIcon} />}
              disabled
              onClick={ignore}
            />
          </PillGroup>
        </div>
      </GuideGroup>
      <GuideGroup label="QuantityStepper · empty, at its limit">
        <div className={styles["row"]}>
          <QuantityStepper
            label="Sample water"
            quantity={0}
            onDecrease={ignore}
            onIncrease={ignore}
          />
          <QuantityStepper
            label="Sample coffee"
            quantity={50}
            canIncrease={false}
            onDecrease={ignore}
            onIncrease={ignore}
          />
        </div>
      </GuideGroup>
      <GuideGroup label="TextField, TextArea, DateField · display weight, roomy, error, hint, counter, time">
        <FieldSamples />
      </GuideGroup>
      <GuideGroup label="StatusNote · with icons, with a dot as in the panels">
        <div className={styles["row"]}>
          <StatusNote tone="progress" text="Saving…" />
          <StatusNote tone="success" text="Saved" />
          <StatusNote
            tone="error"
            text="Couldn't save"
            action={{ label: "Retry", onClick: ignore }}
          />
        </div>
        <div className={styles["row"]}>
          <StatusNote tone="progress" text="Saving…" indicator="dot" />
          <StatusNote tone="success" text="Saved" indicator="dot" />
          <StatusNote
            tone="error"
            text="Couldn't save"
            indicator="dot"
            action={{ label: "Retry", onClick: ignore }}
          />
        </div>
      </GuideGroup>
      <GuideGroup label="AlertBanner · with an action, Garmin key expiry">
        <div className={styles["column"]}>
          <AlertBanner
            message="Couldn't load this day"
            action={{ label: "Retry", onClick: ignore }}
          />
          <AlertBanner message="Your Garmin key expires on 20 Nov 2027. Create a new one in Garmin Connect and update the server." />
        </div>
      </GuideGroup>
      <GuideGroup label="SidePanel · header, cards, footer with Done">
        <div className={styles["row"]}>
          <PanelSample />
        </div>
      </GuideGroup>
    </GuideSection>
  );
}
