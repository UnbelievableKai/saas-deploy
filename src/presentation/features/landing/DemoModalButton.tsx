"use client";

import Link from "next/link";
import { useState } from "react";
import { MaterialIcon } from "@/src/presentation/components/MaterialIcon";
import { Modal } from "@/src/presentation/components/Modal";

export function DemoModalButton() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        className="h-11 px-5 rounded-lg bg-surface-container-lowest text-on-surface text-label-md shadow-sm hover:bg-surface-container transition-all flex items-center gap-2 active:scale-95 cursor-pointer"
        onClick={() => setIsOpen(true)}
        type="button"
      >
        <MaterialIcon className="text-primary text-[20px]" name="play_circle" />
        <span>1분 둘러보기 데모</span>
      </button>

      <Modal
        footer={
          <>
            <button
              className="px-4 py-2 rounded-lg bg-surface-container-lowest text-on-surface text-label-md hover:bg-surface-container cursor-pointer"
              onClick={() => setIsOpen(false)}
              type="button"
            >
              닫기
            </button>
            <Link
              className="px-5 py-2 rounded-lg bg-primary text-on-primary text-label-md hover:bg-primary-container shadow-sm"
              href="/notes"
              onClick={() => setIsOpen(false)}
            >
              체험 시작하기
            </Link>
          </>
        }
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title="CloudNote 빠른 1분 가이드"
        titleIcon="smart_display"
      >
        <div className="space-y-4">
          <p className="text-body-md text-on-surface-variant">
            CloudNote의 AI가 어떻게 실시간 메모를 정리하고 마인드맵으로
            시각화하는지 인터랙티브 튜토리얼을 통해 지금 확인하세요.
          </p>
          <div className="h-48 rounded-lg bg-surface-container-high flex flex-col items-center justify-center text-center p-6 gap-3">
            <MaterialIcon className="text-primary text-[44px]" name="full_hd" />
            <span className="text-label-md text-on-surface font-semibold">
              인터랙티브 데모 시뮬레이션 준비 완료
            </span>
            <span className="text-body-sm text-on-surface-variant">
              별도의 소프트웨어 설치 없이 웹에서 즉시 구동됩니다.
            </span>
          </div>
        </div>
      </Modal>
    </>
  );
}
