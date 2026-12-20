import Link from "next/link";
import type { WorkspaceMemberItem } from "@/src/domain/entities/Dashboard";
import { MaterialIcon } from "@/src/presentation/components/MaterialIcon";
import { UserAvatar } from "@/src/presentation/components/UserAvatar";

interface TeamWorkspaceCardProps {
  members: WorkspaceMemberItem[];
}

export function TeamWorkspaceCard({ members }: TeamWorkspaceCardProps) {
  return (
    <section className="lg:col-span-4 space-y-space-lg">
      {/* Team Collaboration Module */}
      <div className="rounded-xl bg-surface-container-lowest p-space-xl shadow-sm">
        <div className="flex items-center justify-between mb-space-md">
          <h3 className="text-headline-sm text-on-surface">협업 워크스페이스</h3>
          <MaterialIcon className="text-secondary text-[20px]" name="groups" />
        </div>
        <p className="text-body-sm text-on-surface-variant mb-space-lg">
          Pro 플랜에서는 최대 5명의 게스트 에디터를 초대해 실시간 공동 집필이
          가능합니다.
        </p>

        <div className="space-y-space-sm mb-space-lg">
          {members.map((member) => (
            <div
              key={member.id}
              className="flex items-center justify-between p-space-sm rounded-lg bg-surface-container-low"
            >
              <div className="flex items-center gap-space-sm">
                <UserAvatar
                  name={member.fullName}
                  size={32}
                  src={member.avatarUrl}
                />
                <div>
                  <p className="text-label-md text-on-surface font-semibold">
                    {member.fullName}
                  </p>
                  <p className="text-label-sm text-secondary">{member.title}</p>
                </div>
              </div>
              <span
                className={
                  member.isOwner
                    ? "font-mono text-code-md text-primary font-medium"
                    : "text-label-sm text-secondary"
                }
              >
                {member.roleLabel}
              </span>
            </div>
          ))}
        </div>

        <Link
          className="w-full h-10 rounded-lg bg-surface-container text-on-surface text-label-md hover:bg-surface-container-high transition-colors flex items-center justify-center gap-space-xs"
          href="/notes"
        >
          <MaterialIcon className="text-[18px]" name="person_add" />
          새 팀원 초대하기
        </Link>
      </div>

      {/* Help & FAQ Mini Box */}
      <div className="rounded-xl bg-surface-container-low p-space-lg text-on-surface">
        <div className="flex items-start gap-space-md">
          <MaterialIcon
            className="text-primary text-[24px]"
            name="contact_support"
          />
          <div>
            <h4 className="text-label-md font-bold mb-1">
              결제 및 기능 문의가 있으신가요?
            </h4>
            <p className="text-body-sm text-secondary mb-space-md">
              CloudNote 엔터프라이즈 전담 지원팀이 24시간 내에 신속히 답변해
              드립니다.
            </p>
            <div className="flex items-center gap-space-md">
              <a
                className="text-label-md text-primary font-semibold hover:underline"
                href="mailto:help@cloudnote.io"
              >
                1:1 고객센터 문의
              </a>
              <span className="text-outline-variant">•</span>
              <Link
                className="text-label-md text-secondary hover:text-on-surface"
                href="/payment"
              >
                구독 FAQ
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
