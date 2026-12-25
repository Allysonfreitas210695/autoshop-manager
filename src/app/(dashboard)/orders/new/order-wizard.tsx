"use client";

import { ChevronLeft, FileText } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAction } from "next-safe-action/hooks";
import { useState } from "react";
import { toast } from "sonner";

import { createOrderAction } from "@/_actions/orders";
import { ShopSelect } from "@/_components/shared/shop-select";
import { Button } from "@/_components/ui/button";
import type { CustomerRow } from "@/_data-access/customers";
import type { Part } from "@/_data-access/inventory";
import type { ShopOption } from "@/_data-access/shops";
import type {
  LaborItem,
  PartItem,
  Step1Values,
  Step2Values,
  Step3Values,
  Step4Values,
  StepChecklistValues,
} from "@/_schemas/order-wizard";

import { StepIndicator } from "./step-indicator";
import { Step01Client } from "./steps/step-01-client";
import { Step02Description } from "./steps/step-02-description";
import { Step03Parts } from "./steps/step-03-parts";
import { Step04Signature } from "./steps/step-04-signature";
import { StepChecklist } from "./steps/step-checklist";

type WizardState = {
  step1: Partial<Step1Values>;
  stepChecklist: Partial<StepChecklistValues>;
  step2: Partial<Step2Values>;
  step3: Partial<Step3Values>;
  step4: Partial<Step4Values>;
};

const INITIAL_STATE: WizardState = {
  step1: {},
  stepChecklist: {},
  step2: {},
  step3: { parts: [], laborItems: [] },
  step4: {},
};

type OrderWizardProps = {
  shops: ShopOption[];
  customers: CustomerRow[];
  parts: Part[];
  defaultStep1?: Partial<Step1Values>;
};

const DRAFT_KEY = "order-wizard-draft";

function loadDraft(): WizardState {
  if (typeof window === "undefined") return INITIAL_STATE;
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return INITIAL_STATE;
    return { ...INITIAL_STATE, ...(JSON.parse(raw) as Partial<WizardState>) };
  } catch {
    return INITIAL_STATE;
  }
}

export function OrderWizard({
  shops,
  customers,
  parts,
  defaultStep1,
}: OrderWizardProps) {
  const router = useRouter();
  const [shopId, setShopId] = useState(shops[0]?.id);
  const [currentStep, setCurrentStep] = useState(1);
  const [wizardData, setWizardData] = useState<WizardState>(() => {
    const draft = loadDraft();
    if (defaultStep1) {
      return { ...draft, step1: { ...draft.step1, ...defaultStep1 } };
    }
    return draft;
  });

  const { execute, status } = useAction(createOrderAction, {
    onSuccess: ({ data }) => {
      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch {
        /* noop */
      }
      toast.success(`O.S. #${data?.orderNumber} criada com sucesso.`);
      router.push("/orders");
    },
    onError: ({ error }) => {
      toast.error(error.serverError ?? "Erro ao criar O.S.");
    },
  });

  function handleStep1Next(data: Step1Values) {
    setWizardData((prev) => ({ ...prev, step1: data }));
    setCurrentStep(2);
  }

  function handleChecklistNext(data: StepChecklistValues) {
    setWizardData((prev) => ({ ...prev, stepChecklist: data }));
    setCurrentStep(3);
  }

  function handleStep2Next(data: Step2Values) {
    setWizardData((prev) => ({ ...prev, step2: data }));
    setCurrentStep(4);
  }

  function handleStep3Next(data: Step3Values) {
    setWizardData((prev) => ({ ...prev, step3: data }));
    setCurrentStep(5);
  }

  function handleFinalSubmit(
    _data: Step4Values,
    signatureDataUrl: string | null,
  ) {
    const partItems = (
      (wizardData.step3.parts as PartItem[] | undefined) ?? []
    ).map((p) => ({
      description: p.name,
      itemType: "part" as const,
      quantity: p.quantity,
      unitPrice: p.unitPrice,
      serviceId: p.serviceId,
    }));

    const laborItems = (
      (wizardData.step3.laborItems as LaborItem[] | undefined) ?? []
    ).map((l) => ({
      description: l.description,
      itemType: "labor" as const,
      quantity: 1,
      unitPrice: l.price,
    }));

    const checklistJson = wizardData.stepChecklist.items
      ? JSON.stringify(wizardData.stepChecklist)
      : undefined;

    execute({
      shopId,
      plate: wizardData.step1.plate ?? "",
      customerName: wizardData.step1.customerName ?? "",
      vehicleMake: wizardData.step1.vehicleMake,
      vehicleModel: wizardData.step1.vehicleModel ?? "",
      mileage: wizardData.step1.mileage,
      customerId: wizardData.step1.customerId,
      clientReport: wizardData.step2.customerReport,
      diagnosis: wizardData.step2.initialDiagnosis,
      serviceType: wizardData.step2.serviceType,
      priority: wizardData.step2.priority ?? "normal",
      items: [...partItems, ...laborItems],
      checklist: checklistJson,
      signatureUrl: signatureDataUrl ?? undefined,
    });
  }

  function goBack() {
    if (currentStep === 1) {
      router.push("/orders");
    } else {
      setCurrentStep((s) => s - 1);
    }
  }

  const step3Parts = (wizardData.step3.parts as PartItem[] | undefined) ?? [];
  const step3Labor =
    (wizardData.step3.laborItems as LaborItem[] | undefined) ?? [];
  const subtotalParts = step3Parts.reduce(
    (s, p) => s + p.quantity * p.unitPrice,
    0,
  );
  const subtotalLabor = step3Labor.reduce((s, l) => s + l.price, 0);
  const financialSummary = {
    subtotalParts,
    subtotalLabor,
    total: subtotalParts + subtotalLabor,
  };

  const isFinalStep = currentStep === 5;
  const contextBar = wizardData.step1.customerName
    ? `${wizardData.step1.customerName} · ${wizardData.step1.plate ?? "Sem placa"} · ${wizardData.step1.vehicleModel ?? ""}`
    : null;

  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col">
      {/* Header */}
      <div className="border-outline-variant bg-surface border-b px-4 py-4 md:px-8">
        <div className="mx-auto max-w-3xl space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <FileText className="text-secondary size-5 shrink-0" />
              <h1 className="text-label-lg text-on-surface truncate font-mono tracking-wider uppercase">
                Nova Ordem de Serviço
              </h1>
            </div>
            <span className="border-tertiary/30 bg-tertiary/5 text-tertiary text-label-xs shrink-0 rounded-full border px-3 py-1 font-mono tracking-wider uppercase">
              Aguardando
            </span>
          </div>
          <StepIndicator currentStep={currentStep} />
        </div>
      </div>

      {/* Contexto da O.S. */}
      {contextBar && (
        <div className="border-outline-variant bg-surface-container/50 border-b px-4 py-2 md:px-8">
          <p className="text-label-sm text-on-surface-variant mx-auto max-w-3xl truncate font-mono">
            {contextBar}
          </p>
        </div>
      )}

      {/* Conteúdo do step */}
      <div className="flex-1 overflow-y-auto px-4 py-6 md:px-8">
        <div className="mx-auto max-w-3xl">
          {currentStep === 1 && (
            <div className="space-y-6">
              <ShopSelect
                id="wizard-shop"
                shops={shops}
                value={shopId}
                onChange={(e) => setShopId(e.target.value)}
              />
              <Step01Client
                defaultValues={wizardData.step1}
                customers={customers}
                onNext={handleStep1Next}
              />
            </div>
          )}
          {currentStep === 2 && (
            <StepChecklist
              defaultValues={wizardData.stepChecklist}
              onNext={handleChecklistNext}
            />
          )}
          {currentStep === 3 && (
            <Step02Description
              defaultValues={wizardData.step2}
              onNext={handleStep2Next}
            />
          )}
          {currentStep === 4 && (
            <Step03Parts
              defaultValues={wizardData.step3}
              parts={parts}
              onNext={handleStep3Next}
            />
          )}
          {currentStep === 5 && (
            <Step04Signature
              defaultValues={wizardData.step4}
              summary={financialSummary}
              step1={wizardData.step1}
              step2={wizardData.step2}
              step3={wizardData.step3}
              onSubmit={handleFinalSubmit}
            />
          )}
        </div>
      </div>

      {/* Footer fixo */}
      <div className="border-outline-variant bg-surface sticky bottom-0 border-t px-4 py-4 md:px-8">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          <Button
            variant="ghost"
            onClick={goBack}
            className="text-on-surface-variant gap-2"
          >
            <ChevronLeft className="size-4" />
            {currentStep === 1 ? "Cancelar" : "Anterior"}
          </Button>

          <div className="flex gap-2">
            <Button
              variant="ghost"
              className="text-label-sm text-on-surface-variant hidden font-mono sm:flex"
              onClick={() => {
                try {
                  localStorage.setItem(DRAFT_KEY, JSON.stringify(wizardData));
                  toast.success("Rascunho salvo.");
                } catch {
                  toast.error("Não foi possível salvar o rascunho.");
                }
              }}
            >
              Salvar Rascunho
            </Button>

            <Button
              type="submit"
              form="wizard-step-form"
              disabled={isFinalStep && status === "executing"}
              className={
                isFinalStep
                  ? "bg-tertiary text-surface hover:bg-tertiary/90"
                  : ""
              }
            >
              {isFinalStep
                ? status === "executing"
                  ? "Gerando O.S...."
                  : "Gerar O.S."
                : "Próximo Passo →"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
