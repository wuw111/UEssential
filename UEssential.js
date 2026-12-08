/*-----------------------------------------------------------------------
UEssential 基础生存插件 - v1.3.0
Copyright (c) 2024-2026 wuw111. All rights reserved.
[授权声明 - CASAL v1.0]
本项目采用 Cloud-Aware Source-Available License v1.0（CASAL v1.0）授权，协议全文见同目录 LICENSE 文件。
官方发布渠道仅限 GitHub、KLPBBS、MineBBS，禁止未经许可的转载。
运行环境：本插件仅限服务端运行；未经书面许可，不得将本插件或其衍生作品分发至任何客户端设备。
允许二次开发，但修改后的版本用于面向公众的服务器时，必须公开完整源码并继续沿用 CASAL v1.0 协议。
商业使用：允许在商业服务器上部署使用；禁止售卖插件文件、将插件文件置于付费门槛之后，或把插件功能改为付费解锁。
项目地址：https://github.com/wuw111/UEssential
-----------------------------------------------------------------------*/
const PLUGIN_NAME = "UEssential";
const VERSION = [1, 3, 0];
const PREFIX = "§b§l[UEssential]§r ";
const DIR_PATH = "plugins/" + PLUGIN_NAME;
const LANG_PATH = DIR_PATH + "/lang";
const LOG_PATH = "logs/" + PLUGIN_NAME;

if (!File.exists(DIR_PATH)) File.mkdir(DIR_PATH);
if (!File.exists(LANG_PATH)) File.mkdir(LANG_PATH);
if (!File.exists(LOG_PATH)) File.mkdir(LOG_PATH);

const DEFAULT_CONFIG = {
    language: "zh_CN",
    economy: { type: "llmoney", sbName: "money", transferTaxRate: 0.05 },
    wordFilter: { enabled: true, words: ["傻逼", "sb", "死了"] },
    tps: { enabled: true, playerEnabled: true, costFormula: "200 * Math.pow(1.01, count)" },
    ban: {
        enabled: true, cloudBlackBE: true, cloudUniteBan: false, cloudRecordToLocal: false,
        exemptIps: ["127.0.0.1", "::1", "10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16"]
    },
    tpa: {
        enabled: true, timeoutSeconds: 60, refundRate: 0.8, toastNotify: true,
        costFormula: "10 * Math.pow(1.001, count)",
        conditions: { enableLimits: true, targetMinMoney: 10000, senderMinMoney: 20000, sbName: "" }
    },
    tpr: {
        enabled: true, cooldownSeconds: 30, maxAttempts: 10, loadDelayMs: 2000, maxWaitSeconds: 60,
        costFormula: "50 * Math.pow(1.05, count)",
        dimensions: {
            "0": { enabled: true, rangeX: [-10000, 10000], rangeZ: [-10000, 10000], maxY: 300 },
            "1": { enabled: false, rangeX: [-10000, 10000], rangeZ: [-10000, 10000], maxY: 121 },
            "2": { enabled: false, rangeX: [-10000, 10000], rangeZ: [-10000, 10000], maxY: 250 }
        }
    },
    home: {
        enabled: true,
        addCostFormula: "200 * count + count * Math.pow(10, 1.2 + 0.005 * count)",
        goCostFormula: "10 * Math.pow(1.01, count)",
        publish: { enabled: true, maxGlobal: 20, maxPerPlayer: 2, maxDays: 30, costFormula: "3000 * days" }
    },
    warp: { enabled: true, costFormula: "10 * Math.pow(1.01, count) * (count / (count + 0.01))" },
    suicide: { enabled: true, costFormula: "5 * Math.pow(1.001, count)" },
    back: { enabled: true, maxDeathRecords: 5, costFormula: "10 * Math.pow(1.001, count) * Math.pow(index, 0.5)" },
    notice: { enabled: true, content: "§l§e欢迎来到服务器！§r\n这里是基础生存服务器，请和谐游戏。\n输入 §a/notice§r 可以再次查看此公告。" },
    motd: { enabled: false, intervalSeconds: 5, list: ["§b欢迎来到服务器", "§a当前在线: {online}", "§e当前TPS: {tps}"] },
    customCommands: { enabled: true, superAdmins: ["9999999999999999"] },
    playerManage: { enabled: true },
    playerDatabase: { enabled: true, autoBackup: true, backupIntervalDays: 1, maxBackupFiles: 14, queryMinLength: 3 },
    webhub: {
        enabled: true,
        allowAdminActions: true,
        cacheTtlMs: 5000,
        auditTailDays: 3
    }
};

const configPath = DIR_PATH + "/config.json";
if (File.exists(configPath)) {
    let rawContent = File.readFrom(configPath);
    try {
        JSON.parse(rawContent);
    } catch (e) {
        logger.error("检测到 config.json 存在致命语法错误！已重置。");
        File.writeTo(DIR_PATH + "/config_error_backup.json", rawContent || "");
        File.writeTo(configPath, JSON.stringify(DEFAULT_CONFIG, null, 4));
    }
}

const config = new JsonConfigFile(configPath, JSON.stringify(DEFAULT_CONFIG));

function deepMerge(target, source) {
    let modified = false;
    for (let key in source) {
        if (target[key] === undefined) {
            target[key] = source[key];
            modified = true;
        } else if (typeof source[key] === "object" && !Array.isArray(source[key]) && source[key] !== null) {
            if (typeof target[key] !== "object") {
                target[key] = {};
                modified = true;
            }
            if (deepMerge(target[key], source[key])) modified = true;
        }
    }
    return modified;
}

for (let key in DEFAULT_CONFIG) {
    let val = config.get(key);
    if (val === null || val === undefined) {
        config.set(key, DEFAULT_CONFIG[key]);
    } else if (typeof val === "object" && !Array.isArray(val)) {
        if (deepMerge(val, DEFAULT_CONFIG[key])) config.set(key, val);
    }
}

const defaultLangData = {
    "zh_CN": {
        "general.none": "无",
        "general.unknown": "未知",
        "general.no": "否",
        "general.days": "{days} 天",
        "general.back": "返回上级菜单",
        "general.confirm": "确认",
        "general.cancel": "取消",
        "general.page_prev": "上一页",
        "general.page_next": "下一页",
        "general.page_title": "{title} (第 {page}/{total} 页)",
        "general.online": "在线",
        "general.offline": "离线",
        "general.banned": "已封禁",
        "general.permanent": "永久",
        "general.dim_other": "维度 {dim}",
        "general.gm.0": "生存模式",
        "general.gm.1": "创造模式",
        "general.gm.2": "冒险模式",
        "general.gm.6": "旁观模式",
        "general.gm.unknown": "未知模式",
        "lang.switched": "已切换语言至 {lang} / Language switched to {lang}",
        "lang.title": "切换语言 / Switch Language",
        "lang.desc": "请选择您的偏好语言：\nPlease select your preferred language:",
        "error.player_only": "仅限玩家执行此命令。",
        "error.deduct": "扣款失败！",

        "wordfilter.blocked": "操作失败：内容包含违禁词汇！",

        "tps.admin.title": "§l§6=== 服务器 TPS 状态 ===§r\n",
        "tps.admin.current": "当前TPS: §a{tps}§r\n",
        "tps.admin.30s": "30秒平均: §e{tps}§r\n",
        "tps.admin.2m": "2分钟平均: §e{tps}§r\n",
        "tps.admin.5m": "5分钟平均: §6{tps}§r\n",
        "tps.admin.10m": "10分钟平均: §6{tps}§r\n",
        "tps.admin.graph": "10分钟波动图 (10s/点，远→近):\n",
        "tps.player.success": "当前服务器TPS: §a{tps}§r\n扣除查询费: {cost} 金币",
        "tps.player.nomoney": "余额不足以支付查询费 (需 {cost} 金币)",

        "ban.reason.default": "违反服务器规则，如需申诉请联系服务器官方",
        "ban.kick.local": "您已被封禁: {reason}",
        "ban.kick.cloud": "云端黑名单拦截: {reason}",
        "ban.form.title": "封禁系统",
        "ban.form.dropdown": "选择在线玩家",
        "ban.form.dropdown.empty": "(不选择)",
        "ban.form.input_name": "或手动输入玩家名称/XUID",
        "ban.form.name_ph": "玩家名称或 XUID",
        "ban.form.input_days": "封禁时长 (天)",
        "ban.form.days_ph": "留空为永久",
        "ban.form.input_reason": "封禁理由",
        "ban.form.reason_ph": "...",
        "ban.success": "封禁操作已生效。",
        "unban.form.title": "解封系统",
        "unban.none": "无封禁记录。",
        "unban.success": "已解封: {name}",
        "unban.not_found": "未找到该玩家的封禁记录。",
        "unban.console_err": "控制台必须提供目标参数。",

        "ban.err.no_target": "请从下拉列表选择玩家或手动输入玩家名/XUID。",
        "ban.detail.title": "封禁详情",
        "ban.detail.info": "关联玩家名: {names}\n关联XUID: {xuids}\n关联IP: {ips}\n关联ClientID: {cids}\n封禁理由: {reason}\n到期时间: {expire}",
        "ban.detail.btn.unban": "§c确认解除封禁",
        "unban.filter.btn": "§b按关键词筛选 (当前: {kw})",
        "unban.filter.title": "筛选封禁记录",
        "unban.filter.input": "输入玩家名/XUID/理由关键词（留空清除筛选）",
        "unban.exempt_entry": "§e管理排除 IP (封禁豁免)",
        "ban.exempt.title": "排除 IP 管理 (封禁豁免)",
        "ban.exempt.desc": "当前共 {count} 条排除规则（支持精确 IPv4/IPv6 与 CIDR 网段，如 192.168.0.0/16）。\n点击下方规则可移除：",
        "ban.exempt.btn.add": "§a+ 添加排除 IP / 网段",
        "ban.exempt.add.title": "添加排除 IP / 网段",
        "ban.exempt.add.input": "输入精确 IP 或 CIDR 网段",
        "ban.exempt.add.ph": "如 127.0.0.1 或 192.168.0.0/16",
        "ban.exempt.err.invalid": "§c规则格式无效！请输入合法的 IPv4/IPv6 或 CIDR 网段。",
        "ban.exempt.err.dup": "§e该排除规则已存在于名单中。",
        "ban.exempt.err.not_found": "§c名单中未找到该规则。",
        "ban.exempt.add.ok": "§a已添加排除规则: {rule}",
        "ban.exempt.del.confirm_title": "确认移除排除规则",
        "ban.exempt.del.confirm_desc": "确定要从封禁豁免名单中移除以下规则吗？\n\n{rule}\n\n移除后，该地址段将重新参与封禁判定与记录。",
        "ban.exempt.del.ok": "§a已移除排除规则: {rule}",
        "ban.exempt.list.msg": "排除 IP 规则 ({count}): {list}",
        "ban.exempt.usage.add": "用法: /banexempt add <IP或CIDR>",
        "ban.exempt.usage.remove": "用法: /banexempt remove <IP或CIDR>",

        "tpr.disabled": "随机传送功能目前关闭。",
        "tpr.dim_disabled": "当前维度不允许使用随机传送。",
        "tpr.cooldown": "随机传送冷却中，还需等待 {left} 秒。",
        "tpr.nomoney": "余额不足以支付随机传送费 (需 {cost} 金币)。",
        "tpr.already_searching": "您正在进行随机传送，请耐心等待寻找安全点完成！",
        "tpr.searching": "正在寻找安全着陆点... (第 {attempt}/{max} 次尝试)",
        "tpr.success": "随机传送成功！已抵达 {x}, {y}, {z}。扣除费用：{cost} 金币。",
        "tpr.failed": "未能找到安全的随机传送点，已将您传回原处并全额退款。",
        "tpr.timeout": "随机传送超时（目标区块一直未能加载），已将您传回原处并全额退款。",

        "tpa.disabled": "您已关闭TPA功能，无法发起请求。请先使用 /tpaset 开启。",
        "tpa.pending": "您有一个尚未处理的TPA请求，请等待过期或被处理后再发起！",
        "tpa.no_players": "当前没有其他在线玩家！",
        "tpa.form.title": "§l§5传送请求 (TPA)",
        "tpa.form.desc": "请选择您要传送的玩家及传送方式。",
        "tpa.form.target": "选择目标玩家",
        "tpa.form.type": "传送方式",
        "tpa.form.type.tpa": "传送到该玩家身边 (TPA)",
        "tpa.form.type.tpahere": "把该玩家传送过来 (TPA Here)",
        "tpa.target_offline": "目标玩家已离线。",
        "tpa.target_not_found": "找不到目标玩家！",
        "tpa.self": "不能向自己发起 TPA 请求。",
        "tpa.target_disabled": "玩家 {name} 已关闭了 TPA 接收功能。",
        "tpa.limit.target": "请求失败：对方余额未达到接收标准。",
        "tpa.limit.sender": "请求失败：您的余额未达到发起标准。",
        "tpa.fee.insufficient": "您的余额不足以支付本次TPA手续费 ({cost} 金币)。",
        "tpa.confirm.title": "TPA 请求确认",
        "tpa.confirm.desc": "您确认要发起请求吗？\n\n操作: {type}\n费用: §c{cost} 金币§r",
        "tpa.confirm.btn.yes": "确认提交",
        "tpa.confirm.btn.no": "取消",
        "tpa.type.to_target": "传送到 §a{name}§r 身边",
        "tpa.type.to_me": "将 §a{name}§r 传送到您身边",
        "tpa.sent": "请求已发送，等待对方处理... (扣除 {cost} 金币)",
        "tpa.receive.title": "\n§6========================§r",
        "tpa.receive.msg1": "§e {name} 请求 {type}！§r",
        "tpa.receive.msg2": "§e 请输入 §a/ac§e 同意，或 §c/de§e 拒绝。§r",
        "tpa.receive.footer": "§6========================§r\n",
        "tpa.receive.type.tpa": "传送到您的身边",
        "tpa.receive.type.tpahere": "将您传送到他的位置",
        "tpa.no_pending": "您当前没有任何待处理的TPA请求！",
        "tpa.not_found": "找不到来自 {name} 的请求。",
        "tpa.rejected.target": "您拒绝了 {name} 的TPA请求。",
        "tpa.rejected.sender": "{name} 拒绝了您的TPA请求。",
        "tpa.accepted.target": "您同意了 {name} 的TPA请求！",
        "tpa.accepted.sender": "{name} 同意了您的TPA请求！正在传送...",
        "tpa.expired.target": "来自 {name} 的TPA请求已过期。",
        "tpa.expired.sender.refund": "对 {name} 的TPA请求已过期，已退还 {refund} 金币。",
        "tpa.expired.sender.norefund": "对 {name} 的TPA请求已过期。",
        "tpa.set.on": "您的 TPA 功能已开启。",
        "tpa.set.off": "您的 TPA 功能已关闭。",
        "tpa.canceled": "已取消 {count} 个待处理的 TPA 请求，退还 {refund} 金币。",
        "tpa.cancel.none": "你没有待处理的 TPA 请求。",
        "tpa.toast.title": "收到 TPA 传送请求",
        "tpa.toast.body": "{name} 请求{type} (/ac 同意 | /de 拒绝)",

        "eco.main.title": "§l§6经济系统",
        "eco.main.desc": "您当前的余额为：§a{balance}§r\n请选择您要进行的操作：",
        "eco.main.btn.transfer": "发起转账",
        "eco.main.btn.close": "关闭菜单",
        "eco.transfer.no_players": "当前没有其他可转账的在线玩家！",
        "eco.transfer.title": "转账中心",
        "eco.transfer.desc": "请选择收款人并输入金额。\n系统将收取 §c{tax}%§r 的转账税。",
        "eco.transfer.target": "选择在线收款人",
        "eco.transfer.amount": "转账金额 (整数)",
        "eco.transfer.invalid": "金额输入有误，请输入有效的正整数！",
        "eco.transfer.insufficient": "转账失败：您的余额不足。本次需包含税费共 {cost} 金币",
        "eco.transfer.success.sender": "转账成功！向 {name} 转账 {amount} 金币 (已支付税金 {tax})。",
        "eco.transfer.success.target": "您收到了来自 {name} 的 {amount} 金币转账！",
        "eco.transfer.rollback": "系统错误：向对方加款失败，已退还您的转账与税金！",
        "eco.transfer.fail": "系统错误：扣款失败！",
        "eco.offline.receive": "§a您收到了一笔离线转账/拨款！\n§e金额: §a{amount}\n§e发件人: §b{sender}\n§e时间: §7{time}\n§e留言: §f{note}",
        "eco.offline.deduct": "§c系统在您离线期间扣除了款项！\n§e金额: §c{amount}\n§e操作人: §b{sender}\n§e时间: §7{time}\n§e留言: §f{note}",
        "eco.offline.notify": "§a经济账户变动通知\n§e操作方: §b{sender}\n§e时间: §7{time}\n§e留言: §f{note}",
        "eco.transfer.offline_search_hint": "--- 使用下方输入框搜索离线玩家 ---",
        "eco.transfer.search_input": "或输入要搜索的离线玩家名称 (留空则使用上方下拉列表)",
        "eco.transfer.search_ph": "最少3个字符",
        "eco.transfer.note_input": "转账备注留言 (可选)",
        "eco.transfer.note_ph": "最多50字",
        "eco.transfer.note_toolong": "§c转账备注过长！最多50个字符。",
        "eco.transfer.search_tooshort": "§c搜索名称太短，请至少输入 {min} 个字符以防止误操作。",
        "eco.transfer.search_none": "§c未找到任何匹配该名称的玩家记录！",
        "eco.transfer.select.title": "选择转账目标",
        "eco.transfer.select.desc": "找到多个匹配项，请点击以选择确切的收款玩家：",
        "eco.transfer.last_online": "最后上线: {time}",
        "eco.transfer.err.noselect": "§c操作失败：请从下拉列表中选择有效的在线玩家，或者在下方输入框填写离线玩家名称！",
        "eco.transfer.confirm.title": "转账最终确认",
        "eco.transfer.confirm.desc": "§e收款人: §a{name}\n§e转账金额: §a{amount}\n§e手续费: §c{tax}\n§e总扣除: §c{total}\n§e备注留言: §f{note}\n\n您确认要立即执行此转账吗？",
        "eco.transfer.confirm.yes": "确认转账",
        "eco.transfer.confirm.no": "取消",
        "eco.receive.online": "§a您收到了一笔转账！\n§e金额: §a{amount}\n§e发件人: §b{sender}\n§e留言: §f{note}",
        "eco.transfer.offline_pending": "§e目标玩家当前离线，由于使用记分板经济，款项已在系统暂存，将在对方下次上线时自动到账。",

        "home.disabled": "家园系统目前已关闭。",
        "home.not_found": "找不到名为 {name} 的家园传送点。",
        "home.add.exist": "名为 {name} 的家园已存在！",
        "home.add.nomoney": "余额不足以添加家园 (需 {cost} 金币)。",
        "home.add.success": "成功添加家园 [{name}]！扣除费用：{cost} 金币。",
        "home.delete.success": "成功删除家园 [{name}]。",
        "home.go.nomoney": "余额不足以传送至家园 (需 {cost} 金币)。",
        "home.go.success": "已传送到家园 [{name}]。扣除传送费：{cost} 金币。",
        "home.main.title": "§l§2家园系统",
        "home.main.desc": "请选择你要进行的操作：",
        "home.main.btn.go": "前往家园",
        "home.main.btn.add": "添加家园 (当前坐标)",
        "home.main.btn.delete": "删除家园",
        "home.main.btn.publish": "管理公开家园",
        "home.add.title": "添加家园",
        "home.add.name": "输入家园名称",
        "home.add.name_ph": "家园名称",
        "home.delete.title": "删除家园",
        "home.go.title": "前往家园",
        "home.go.desc": "本次前往家园费用: §e{cost} 金币§r\n点击要前往的家园：",
        "home.go.btn": "{name}\n[{dim}] {x}, {y}, {z}",
        "home.delete.desc": "请选择要删除的家园（删除前将二次确认）：",
        "home.delete.confirm_title": "确认删除家园",
        "home.delete.confirm_desc": "确定要永久删除家园 [{name}] 吗？\n若该家园已公开也将同时下架且不退费。",
        "home.pub.remove.confirm_title": "确认下架公开家园",
        "home.pub.remove.confirm_desc": "确定要下架公开家园 [{name}] 吗？\n注意：下架后剩余天数与费用概不退还！",
        "home.pub.list.desc_v2": "当前共 {count} 个公开家园 | 本次传送费用: §e{cost} 金币§r",
        "home.pub.list.btn": "[{publisher}] {name}\n[{dim}] {x}, {y}, {z} | 剩余 {days} 天",
        "home.pub.admin.confirm_title": "确认强制下架公开家园",
        "home.pub.admin.confirm_desc": "确定要强制删除 [{publisher}] 的公开家园 [{name}] 吗？",
        "home.none": "你没有任何家园传送点。",
        "home.pub.title": "公开家园管理",
        "home.pub.btn.create": "公开发布家园传送点",
        "home.pub.btn.remove": "下架已发布的家园",
        "home.pub.disabled": "公开家园系统已关闭。",
        "home.pub.full_global": "全服公开家园数量已达上限！",
        "home.pub.full_player": "你发布的公开家园数量已达上限！",
        "home.pub.no_available": "你没有可公开的家园 (可能已全部发布)。",
        "home.pub.create.title": "发布公开家园",
        "home.pub.create.desc": "公开发布后，所有玩家均可传送。最长可公开 {max} 天。",
        "home.pub.create.select": "选择要发布的家园",
        "home.pub.create.days": "公开天数 (整数)",
        "home.pub.invalid_days": "输入的公开天数无效。",
        "home.pub.failed": "发布失败：可能由于容量限制或该家园已发布。",
        "home.pub.nomoney": "余额不足以支付发布费用 (需 {cost} 金币)。",
        "home.pub.success": "成功发布家园[{name}] {days} 天！扣除费用：{cost} 金币。",
        "home.pub.remove.title": "下架公开家园",
        "home.pub.remove.desc": "注意：下架为一次性操作，剩余时间和费用概不退还！\n请选择你要下架的家园：",
        "home.pub.remove.btn": "{name}\n剩余: {days} 天",
        "home.pub.remove.none": "你没有任何正在公开的家园。",
        "home.pub.remove.success": "成功下架公开家园 [{name}]。",
        "home.pub.list.title": "公开家园列表",
        "home.pub.list.desc": "选择一个公开家园进行传送：",
        "home.pub.list.none": "当前没有任何公开的家园。",
        "home.pub.admin.title": "§c管理公开家园",
        "home.pub.admin.desc": "点击强制删除公开传送点：",
        "home.pub.admin.removed": "已强制删除公开家园 [{name}]。",

        "warp.manage.title": "管理 Warp",
        "warp.manage.content": "请选择操作：",
        "warp.manage.add_current": "以当前坐标新增 Warp",
        "warp.manage.add_custom": "自定义坐标新增 Warp",
        "warp.manage.edit": "编辑 Warp",
        "warp.manage.delete": "删除 Warp",
        "warp.add.title": "新增 Warp",
        "warp.add.name": "Warp 名称",
        "warp.add.icon": "Warp 图标路径 (可选)",
        "warp.add.icon_ph": "textures/... (留空为无)",
        "warp.add.dim": "维度",
        "warp.add.success": "Warp [{name}] 添加成功！",
        "warp.add.exist": "同名 Warp 已存在！",
        "warp.del.title": "删除 Warp",
        "warp.del.content": "请选择要删除的 Warp：",
        "warp.del.success": "Warp [{name}] 已删除。",
        "warp.edit.title": "编辑 Warp",
        "warp.edit.success": "Warp [{name}] 修改成功！",
        "warp.none": "当前没有任何 Warp 传送点。",
        "warp.title": "Warp 传送点",
        "warp.desc": "本次地标传送费用: §e{cost} 金币§r\n请选择目标地标：",
        "warp.btn": "{name}\n[{dim}] {x}, {y}, {z}",
        "warp.del.confirm_title": "确认删除地标",
        "warp.del.confirm_desc": "确定要删除地标 [{name}] 吗？此操作不可撤销。",
        "warp.nomoney": "余额不足以支付 Warp 传送费 (需 {cost} 金币)",
        "warp.success": "已传送到地标 {name}。扣除传送费：{cost} 金币",
        "warp.invalid": "选择的坐标数据无效。",
        "warp.not_found": "找不到名为 {name} 的地标传送点。",

        "suicide.success": "您已结束了自己的生命。扣除手续费：{cost} 金币",
        "suicide.nomoney": "余额不足以支付自杀手续费 (需 {cost} 金币)",

        "back.success": "已返回死亡点。扣除手续费：{cost} 金币",
        "back.nomoney": "余额不足以支付返回手续费 (需 {cost} 金币)",
        "back.none": "尚未找到您的死亡记录。",
        "back.title": "选择要返回的死亡点",
        "back.dim_0": "主世界",
        "back.dim_1": "下界",
        "back.dim_2": "末地",
        "back.btn": "时间: {time}\n地点: [{dim}] {x}, {y}, {z} (需 {cost} 金币)",

        "notice.title": "§l服务器公告",
        "notice.btn.ok": "确定",
        "notice.btn.never": "收到且不再展示",
        "notice.set_never": "已设置不再自动弹出此公告。",

        "cuscmd.error.deleted": "此自定义命令已被管理员删除，将在下一次服务器重启后完全清除。",
        "cuscmd.manage.title": "自定义命令管理",
        "cuscmd.manage.desc": "利用此功能，可桥接任意插件或原版指令系统：",
        "cuscmd.manage.create": "创建自定义命令",
        "cuscmd.manage.delete": "删除自定义命令",
        "cuscmd.error.perm": "§c权限不足：必须为配置表中的超级管理员才可删除自定义命令！",
        "cuscmd.form.name": "主命令名称 (纯小写字母/字母+数字，禁止纯数字或特殊符号)",
        "cuscmd.form.name_ph": "如: test",
        "cuscmd.form.desc": "命令简介/描述",
        "cuscmd.form.desc_ph": "出现在玩家输入时的补全提示中",
        "cuscmd.form.desc_def": "自定义映射命令",
        "cuscmd.form.alias": "辅助别名 (可选，纯小写字母/数字，禁止纯数字或特殊符号)",
        "cuscmd.form.alias_ph": "留空则不设置别名",
        "cuscmd.form.target": "映射的目标命令 (支持变量 %name%)",
        "cuscmd.form.target_ph": "如: warp go 主城",
        "cuscmd.form.executor": "指令执行者身份",
        "cuscmd.form.exec_player": "玩家身份执行",
        "cuscmd.form.exec_console": "以控制台权限执行",
        "cuscmd.form.append": "接收后续不确定参数并自动追加？\n(若开启，/命令 [参数] 均会向后拼接)",
        "cuscmd.err.name_invalid": "§c注册失败：命令名称非法！必须仅包含小写英文字母与数字。",
        "cuscmd.err.name_num": "§c注册失败：命令名称不能为纯数字！请包含至少一个英文字母。",
        "cuscmd.err.alias_invalid": "§c注册失败：别名非法！必须仅包含小写英文字母与数字。",
        "cuscmd.err.alias_num": "§c注册失败：命令别名不能为纯数字！",
        "cuscmd.err.target_empty": "§c注册失败：目标映射命令不能为空！",
        "cuscmd.err.admin_only": "§c注册失败：高危权限拦截！您并非指定的超级管理员，无法创建“控制台”级别的映射指令。",
        "cuscmd.err.exists": "§c注册失败：该自定义命令映射已经存在！",
        "cuscmd.success.create": "§a高级指令桥接映射 /{cmd} 创建成功并已上线！",
        "cuscmd.err.conflict": "§c指令上线失败：该命令标识符已被原版系统或其他插件锁定占用。",
        "cuscmd.del.none": "§c当前运行环境中没有任何可用的自定义命令。",
        "cuscmd.del.desc": "请选择需要注销的指令项：\n(警告：删除后即刻失效，但客户端提示需在服务器重启后方可完全清除)",
        "cuscmd.success.delete": "§a指令映射 /{cmd} 已被强制吊销。",

        "pm.err.not_found": "§c找不到目标玩家！",
        "pm.success.look": "§a已进入旁观模式并传送到 {name}",
        "pm.success.money": "§a已强制调整玩家资金: {amount}",
        "pm.success.crash": "§a已向客户端发送崩溃指令。",
        "pm.err.unknown_action": "§c未知操作。",
        "pm.main.desc": "请选择一个在线玩家进行操作：",
        "pm.err.no_online": "§c当前无在线玩家",
        "pm.target.title": "管理: {name}",
        "pm.target.desc": "请选择你要对该玩家进行的操作：",
        "pm.target.btn.look": "视奸 (Spectate)",
        "pm.target.btn.talk": "替身发言 (Talk As)",
        "pm.target.btn.cmd": "替身执行命令 (Command As)",
        "pm.target.btn.money": "资金管理 (Money)",
        "pm.target.btn.status": "查看状态信息 (Status)",
        "pm.target.btn.ban": "反作弊-加入黑名单 (Ban)",
        "pm.target.btn.crash": "反作弊-崩溃客户端 (Crash)",
        "pm.target.btn.kick": "反作弊-踢出玩家 (Kick)",
        "pm.err.offline": "§c目标玩家已离线或无效",
        "pm.talk.title": "替身发言",
        "pm.talk.input": "输入发言内容",
        "pm.cmd.title": "替身执行命令",
        "pm.cmd.input": "输入需代为执行的命令 (不带/)",
        "pm.money.title": "资金管理",
        "pm.money.input": "输入增加或减少的金币数值 (负数为减少)",
        "pm.money.success": "§a强制资金操作已生效。",
        "pm.kick.title": "踢出玩家",
        "pm.kick.input": "踢出理由 (可选)",
        "pm.kick.def": "违规",
        "pm.kick.fallback": "被管理员踢出服务器",
        "pm.ban.title": "加入黑名单",
        "pm.ban.label": "目标: {name} ({xuid})",
        "pm.ban.days": "封禁时长 (天), 留空为永久",
        "pm.ban.reason": "封禁理由",
        "pm.status.title": "玩家信息: {name}",
        "pm.status.info": "名称: {name}\nXUID: {xuid}\nUUID: {uuid}\nIP: {ip}\nClientID: {cid}\nOS: {os}\n累积在线时长: {time} 分钟\n\n--- 背包物品 (点击审查NBT) ---",
        "pm.status.item": "数量: {count} | 格子编号: {slot}",
        "pm.status.no_nbt": "该物品无 NBT 数据附着",
        "pm.status.nbt_title": "物品 NBT 审查[插槽 {slot}]",
        "pm.status.nbt_info": "物品: {name}\n数量: {count}\n类型ID: {type}\n\n==== NBT 结构 ====\n{nbt}",
        "pm.status.btn.back": "返回上级菜单",
        "pm.status.btn.copy": "复制该物品到我的背包",
        "pm.status.copy.success": "§a物品已成功复制到你的背包！",
        "pm.status.copy.fail": "§c复制失败：你的背包已满或无法获取背包对象。",
        "pm.status.item.empty": "§c该槽位物品已被移动或变为空！",
        "pm.off.title": "离线玩家管理: {name}",
        "pm.off.info": "当前名: {name}\n曾用名: {history}\nXUID: {xuid}\nIP地址历史: {ips}\n设备ClientID历史: {cids}\n服务器累积游玩时长: {time} 分钟\n最后上线记录: {last}\n\n§c[注意]§r 目标目前处于离线状态，背包等游戏内动态数据无法获取。",
        "pm.off.btn.ban": "加入黑名单 (Offline Ban)",
        "pm.off.btn.money": "资金管理 (Offline Money)",
        "pm.off.ban.title": "离线封禁操作",
        "pm.off.ban.label": "封禁目标: {name}\n目标XUID: {xuid}",
        "pm.off.ban.days": "封禁时长 (单位: 天)",
        "pm.off.ban.days_ph": "留空则代表永久封禁",
        "pm.off.ban.reason": "封禁理由/备注",
        "pm.off.money.title": "离线资金管理",
        "pm.off.money.input": "输入需要为该玩家增加或扣除的金币数值 (负数代表扣除)",
        "pm.off.money.success_ll": "§a执行成功！离线资金操作已通过底层 LLMoney API 强行生效。",
        "pm.off.money.note": "管理员资金操作",
        "pm.off.money.success_sb": "§a执行成功！由于使用记分板经济，款项操作已存入离线队列，将在目标下次上线时自动生效。",

        "pm.main.title": "玩家管理中心",
        "pm.main.overview": "当前在线: {online} 人 | 数据库建档: {total} 人\n生效中封禁: {bans} 条 | 排除IP规则: {exempts} 条{spectateTip}",
        "pm.main.spectate_tip": "\n§e[提示] 您当前正处于视奸旁观状态",
        "pm.main.btn.unlook": "§e退出视奸并返回原位",
        "pm.main.btn.online": "在线玩家管理 ({count} 人)",
        "pm.main.btn.search": "搜索全服玩家 (含离线)",
        "pm.main.btn.bans": "封禁记录管理",
        "pm.main.btn.exempt": "排除 IP 管理 (封禁豁免)",
        "pm.main.btn.pdb": "玩家数据库中心",
        "pm.online.title": "在线玩家列表",
        "pm.online.btn": "{name}{banTag}\n[{dim}] 延迟: {ping}ms | 余额: {bal}",
        "pm.success.unlook": "§a已退出视奸模式，并传回原位置（{mode}）。",
        "pm.err.not_looking": "§e您当前未处于视奸状态。",
        "pm.success.tp": "§a已传送至 {name} 身边。",
        "pm.success.tphere": "§a已将 {name} 传送到您身边。",
        "pm.success.gm": "§a已将 {name} 的游戏模式切换为 {mode}。",
        "pm.success.heal": "§a已为 {name} 恢复满血与满饱食度。",
        "pm.target.desc_v2": "状态: {gm} | 生命: {hp}/{maxHp} | 位置: [{dim}] {x}, {y}, {z}\n延迟: {ping}ms (丢包 {loss}%) | 余额: {bal}\n家园: {homes} 个 | 备注: {notes} 条{banLine}",
        "pm.target.ban_line": "\n§c[警告] 该玩家当前命中封禁记录: {reason}",
        "pm.target.btn.tp": "快捷传送 (前往 / 拉来)",
        "pm.target.btn.gm_heal": "模式切换与恢复",
        "pm.target.btn.homes": "家园管理 ({count} 个)",
        "pm.target.btn.alts": "关联小号排查",
        "pm.target.btn.notes": "管理员备注 ({count} 条)",
        "pm.target.btn.puppet": "替身发言 / 执行命令",
        "pm.tp.title": "快捷传送: {name}",
        "pm.tp.btn.to": "传送到该玩家身边",
        "pm.tp.btn.here": "将该玩家拉到我身边",
        "pm.gm.title": "模式与状态恢复: {name}",
        "pm.gm.btn.0": "切换为 生存模式",
        "pm.gm.btn.1": "切换为 创造模式",
        "pm.gm.btn.2": "切换为 冒险模式",
        "pm.gm.btn.6": "切换为 旁观模式",
        "pm.gm.btn.heal": "§a一键满血并恢复饱食度",
        "pm.puppet.title": "替身操作: {name}",
        "pm.money.desc": "玩家 {name} 当前余额: §a{bal}§r",
        "pm.money.note": "操作备注 (可选)",
        "pm.money.note_def": "管理员资金调整",
        "pm.kick.confirm_title": "确认踢出玩家",
        "pm.kick.confirm_desc": "确定要踢出在线玩家 §e{name}§r 吗？\n理由: {reason}",
        "pm.success.kick": "§a已将 {name} 踢出服务器。",
        "pm.crash.confirm_title": "高危操作确认：崩溃客户端",
        "pm.crash.confirm_desc": "§c确定要向 {name} 发送崩溃指令吗？此操作将导致对方游戏客户端立即闪退。",
        "pm.status.info_v2": "名称: {name}\nXUID: {xuid}\nUUID: {uuid}\nIP: {ip} | OS: {os}\nClientID: {cid}\n延迟: {ping}ms | 丢包: {loss}%\n模式: {gm} | 生命: {hp}/{maxHp}\n位置: [{dim}] {x}, {y}, {z}\n余额: {bal} | 累计在线: {time} 分钟\n注册时间: {reg} | 登录次数: {logins}\n\n--- 请选择要审查的容器 ---",
        "pm.status.btn.inv": "主背包 ({count} 格非空)",
        "pm.status.btn.armor": "盔甲栏 ({count} 格非空)",
        "pm.status.btn.offhand": "副手 ({item})",
        "pm.status.btn.ender": "末影箱 ({count} 格非空)",
        "pm.container.title": "{name} - {label}",
        "pm.container.label.inv": "主背包",
        "pm.container.label.armor": "盔甲栏",
        "pm.container.label.offhand": "副手",
        "pm.container.label.ender": "末影箱",
        "pm.container.empty": "该容器当前为空。",
        "pm.status.btn.remove": "§c没收 / 清除该格物品",
        "pm.status.remove.confirm_title": "确认没收物品",
        "pm.status.remove.confirm_desc": "确定要从 {name} 的 {label} 槽位 {slot} 清除以下物品吗？\n\n{item} x{count}\n\n§c清除后不可恢复！",
        "pm.status.remove.ok": "§a已清除该格物品。",
        "pm.status.remove.fail": "§c清除物品失败或该槽位已变化。",
        "pm.off.info_v2": "当前名: {name}\n曾用名: {history}\nXUID: {xuid}\n注册时间: {reg} | 登录次数: {logins}\n最后设备 OS: {os}\n当前余额: {bal} | 待结算离线账单: {pending} 笔\nIP地址历史: {ips}\n设备ClientID历史: {cids}\n累计在线: {time} 分钟 | 最后上线: {last}\n封禁状态: {banStatus}\n管理员备注: {notes} 条 | 历史封禁: {banHist} 次",
        "pm.off.ban_status_active": "§c封禁中 ({reason} | 到期: {expire})",
        "pm.off.ban_status_none": "§a正常 (未封禁)",
        "pm.off.btn.ban_detail": "§e查看当前封禁 / 解除封禁",
        "pm.off.btn.ban_hist": "处罚历史 ({count} 条)",
        "pm.off.ban_hist.title": "处罚历史: {name}",
        "pm.off.ban_hist.empty": "该玩家暂无处罚历史记录。",
        "pm.off.ban_hist.item": "[{action}] {time} ({op})\n{duration} | {reason}",
        "pm.off.money.desc": "目标: {name}\n当前离线余额: {bal}",
        "pm.off.money.note_input": "操作备注 (可选)",
        "pm.homes.title": "家园管理: {name}",
        "pm.homes.empty": "该玩家没有任何家园传送点。",
        "pm.homes.btn": "{homeName}{pubTag}\n[{dim}] {x}, {y}, {z}",
        "pm.homes.pub_tag": " §b[公开中]",
        "pm.homes.detail_title": "家园操作: {name} - {home}",
        "pm.homes.detail_desc": "坐标: [{dim}] {x}, {y}, {z}\n公开状态: {pub}",
        "pm.homes.btn.tp": "传送到该家园检查",
        "pm.homes.btn.del": "§c强制删除该家园",
        "pm.homes.del_confirm_title": "确认强制删除家园",
        "pm.homes.del_confirm_desc": "确定要强制删除玩家 {name} 的家园 [{home}] 吗？\n若该家园已公开也将一并下架。",
        "pm.homes.del_ok": "§a已强制删除 {name} 的家园 [{home}]。",
        "pm.homes.tp_ok": "§a已传送至 {name} 的家园 [{home}]。",
        "pm.alts.title": "关联小号排查: {name}",
        "pm.alts.desc": "同公网 IP 关联: {ipCount} 人 | 同设备 ClientID 关联: {cidCount} 人\n(已自动排除本地与豁免 IP)\n点击下方账号可直接跳转管理：",
        "pm.alts.empty": "未发现任何同 IP 或同设备的关联账号。",
        "pm.alts.btn.ban_all": "§c一键连坐封禁全部关联账号 ({count} 人)",
        "pm.alts.item": "{name} [{matchType}] {tags}\nXUID: {xuid} | 上线: {last}",
        "pm.alts.match_ip": "IP",
        "pm.alts.match_cid": "设备",
        "pm.alts.ban_all.title": "连坐封禁确认",
        "pm.alts.ban_all.label": "将连坐封禁主目标 {name} 及全部 {count} 个关联账号（共 {total} 人）",
        "pm.alts.ban_all.ok": "§a已完成连坐封禁，共处理 {total} 个账号。",
        "pm.notes.title": "管理员备注: {name}",
        "pm.notes.desc": "共 {count} 条备注，点击某条备注可查看或删除：",
        "pm.notes.empty": "暂无管理员备注。",
        "pm.notes.btn.add": "§a+ 新增备注",
        "pm.notes.add.title": "新增管理员备注",
        "pm.notes.add.input": "备注内容 (最多200字)",
        "pm.notes.add.ok": "§a已添加备注。",
        "pm.notes.add.err": "§c备注内容不能为空或超过200字。",
        "pm.notes.del_confirm_title": "确认删除备注",
        "pm.notes.del_confirm_desc": "时间: {time}\n操作人: {op}\n内容: {text}\n\n确定要删除这条备注吗？",
        "pm.notes.del_ok": "§a已删除该条备注。",

        "pdb.refresh.success": "§a数据库已计算刷新完毕。当前KVDB内记录总数: {kv} | 注册记录数: {reg}",
        "pdb.export.success": "§a操作成功！数据库全量数据已手动导出至文件: {path}",
        "pdb.query.usage": "§c指令使用错误：请输入要搜索的玩家名称片段！用法: /playerdatabase query [名字]",
        "pdb.query.short": "§c搜索字段太短！为防止误操作和服务器卡顿，请至少输入 {min} 个字符。",
        "pdb.query.none": "§c检索完毕：未在数据库中找到任何匹配该名称的玩家记录。",
        "pdb.info.title": "玩家数据库信息",
        "pdb.info.desc": "历史总注册玩家数: {total}\n\n7日内新注册玩家名单:",
        "pdb.info.player": "[{name}]\n注册: {date} {time} | 游玩: {play}分钟",
        "pdb.info.none": "历史总注册玩家数: {total}\n\n近7日内无任何新注册玩家记录。",
        "pdb.query.title": "检索结果: {query}",
        "pdb.query.desc": "检索完毕，共找到 {count} 名符合条件的玩家，点击可查看详情并执行管理操作：",
        "pdb.query.btn": "{name}\nXUID: {xuid} | 上线: {last}",
        "pdb.menu.desc": "历史总注册玩家: {total}\n今日新注册: {today} | 7日活跃: {active7}\n当前在线玩家: {online}",
        "pdb.menu.btn.search": "§b综合检索玩家 (名/XUID/IP/设备)",
        "pdb.menu.btn.recent7": "近 7 日新注册玩家",
        "pdb.menu.btn.last_online": "最近上线玩家",
        "pdb.menu.btn.top_time": "累计在线时长排行",
        "pdb.menu.btn.noted": "已记录备注的玩家",
        "pdb.menu.btn.refresh": "刷新内存索引与统计",
        "pdb.menu.btn.export": "手动导出全量备份",
        "pdb.search.title": "综合检索玩家",
        "pdb.search.mode": "检索维度",
        "pdb.search.mode.all": "全部字段 (名字/XUID/IP/ClientID)",
        "pdb.search.mode.name": "玩家名 / 曾用名",
        "pdb.search.mode.xuid": "XUID",
        "pdb.search.mode.ip": "IP 地址",
        "pdb.search.mode.cid": "设备 ClientID",
        "pdb.search.input": "输入检索关键词",
        "pdb.search.ph": "至少 {min} 个字符（16位XUID或IP不受限制）",
        "pdb.list.recent7": "近 7 日新注册玩家",
        "pdb.list.last_online": "最近上线玩家",
        "pdb.list.top_time": "累计在线时长排行",
        "pdb.list.noted": "有备注的玩家档案",
        "pdb.list.empty": "当前分类下暂无玩家记录。",
        "pdb.list.item_btn": "{name} {tags}\n上线: {last} | 时长: {play}m",
        "pdb.query.btn_v2": "{name} {tags}\nXUID: {xuid} | 上线: {last} | 时长: {play}m",
        "pdb.info.not_found": "未在数据库或在线玩家中找到目标: {target}",
        "pdb.console.stats": "玩家数据库统计 | 总建档: {total} | 今日新注册: {today} | 7日活跃: {active7} | 当前在线: {online}",
        "pdb.console.query_header": "匹配 {count} 人（最多显示20条）：",
        "pdb.console.query_row": "{name} ({xuid}) | 时长:{play}m | 上线:{last}",
        "pdb.info.usage": "用法: /pdb info <玩家名或XUID>",
        "pdb.console.info": "玩家档案: {name} ({xuid})\n状态: {status} | 封禁: {ban} | 余额: {bal}\n在线时长: {play}m | 登录次数: {logins} | OS: {os}\n最后上线: {last} | 关联小号: IP={ipCount}, 设备={cidCount}",

        "api.eco.add.online": "§a您收到了一笔通过系统 API 下发的拨款！\n§e金额: §a{amount}\n§e操作方: §b{sender}\n§e留言: §f{note}",
        "api.eco.reduce.online": "§c系统通过 API 扣除了您的部分资金！\n§e金额: §c{amount}\n§e操作方: §b{sender}\n§e留言: §f{note}"
    }
};

for (let locale in defaultLangData) {
    let langFile = LANG_PATH + "/" + locale + ".json";
    if (!File.exists(langFile)) {
        File.writeTo(langFile, JSON.stringify(defaultLangData[locale], null, 4));
    } else {
        try {
            let existingLang = JSON.parse(File.readFrom(langFile) || "{}");
            let langModified = false;
            for (let k in defaultLangData[locale]) {
                if (existingLang[k] === undefined) {
                    existingLang[k] = defaultLangData[locale][k];
                    langModified = true;
                }
            }
            if (langModified) {
                File.writeTo(langFile, JSON.stringify(existingLang, null, 4));
            }
        } catch (e) {
            logger.warn(`语言文件 ${langFile} 解析失败，将跳过自动补全: ${e}`);
        }
    }
}

i18n.load(LANG_PATH, config.get("language"), defaultLangData);

const dataDb = new JsonConfigFile(DIR_PATH + "/data.json", JSON.stringify({
    tprCounts: {}, tpaCounts: {}, warpCounts: {}, suicideCounts: {}, backCounts: {}, homeGoCounts: {}, tpaSettings: {}, playerLangs: {}, tpsCounts: {}, noticeReads: {}
}));
const warpDb = new JsonConfigFile(DIR_PATH + "/warps.json", "{}");
const deathDb = new JsonConfigFile(DIR_PATH + "/DeathPort.json", "{}");
const homeDb = new JsonConfigFile(DIR_PATH + "/homes.json", "{}");
const pubHomeDb = new JsonConfigFile(DIR_PATH + "/pubhomes.json", "{}");
const banDb = new JsonConfigFile(DIR_PATH + "/bans.json", JSON.stringify({ list: [] }));

const cusCmdDb = new JsonConfigFile(DIR_PATH + "/cuscmds.json", JSON.stringify({
    list: {
        "hub": {
            alias: "",
            targetCmd: "warp go 主城",
            desc: "快速传送回主城地标",
            runAsConsole: false,
            hasArgs: false
        }
    }
}));

let pdbKV = new KVDatabase(DIR_PATH + "/player_data_kv");
if (!pdbKV) {
    logger.fatal("KVDatabase 初始化失败！请重启服务端释放死锁文件。");
}
ll.onUnload(() => { if (pdbKV) { pdbKV.close(); pdbKV = null; } });

const oldPdbPath = DIR_PATH + "/playerdatabase.json";
if (File.exists(oldPdbPath)) {
    try {
        let oldDataStr = File.readFrom(oldPdbPath);
        if (oldDataStr) {
            let oldData = JSON.parse(oldDataStr);
            for (let xuid in oldData) {
                pdbKV.set(xuid, JSON.stringify(oldData[xuid]));
            }
            File.writeTo(DIR_PATH + "/playerdatabase_backup_" + system.getTimeObj().Y + system.getTimeObj().M + system.getTimeObj().D + ".json", oldDataStr);
            File.delete(oldPdbPath);
            logger.info("已成功将旧版 playerdatabase.json 迁移至新一代 KVDatabase。");
        }
    } catch (e) {
        logger.error("旧版玩家数据库迁移失败: " + e);
    }
}

const regDb = new JsonConfigFile(DIR_PATH + "/regplayer.json", JSON.stringify({ total: 0, records: {} }));
const offlineDb = new JsonConfigFile(DIR_PATH + "/offline_transfers.json", "{}");

function pdbGet(xuid) {
    if (!pdbKV || !xuid) return null;
    let raw = pdbKV.get(xuid);
    if (!raw) return null;
    let pData = JSON.parse(raw);
    if (!pData.firstJoinTime) {
        let idxEntry = PdbIndex.get(xuid);
        if (idxEntry && idxEntry.firstJoinTime) pData.firstJoinTime = idxEntry.firstJoinTime;
    }
    if (!Array.isArray(pData.notes)) pData.notes = [];
    if (!Array.isArray(pData.banHistory)) pData.banHistory = [];
    if (pData.loginCount == null) pData.loginCount = 0;
    if (pData.lastOs == null) pData.lastOs = "";
    return pData;
}

const PdbIndex = {
    entries: new Map(),
    build: function () {
        this.entries.clear();
        if (!pdbKV) return;
        let regData = JSON.parse(regDb.read() || '{"total":0,"records":{}}');
        let regRecords = regData.records || {};
        let keys = pdbKV.listKey();
        for (let k of keys) {
            let raw = pdbKV.get(k);
            if (!raw) continue;
            let pData = JSON.parse(raw);
            if (!pData.firstJoinTime && regRecords[k] && regRecords[k].ts) {
                pData.firstJoinTime = regRecords[k].ts;
            }
            this.upsert(k, pData);
        }
    },
    upsert: function (xuid, pData) {
        if (!xuid || !pData) return;
        let hist = Array.isArray(pData.historyname) ? pData.historyname.slice() : [];
        let existing = this.entries.get(xuid);
        let firstJoin = pData.firstJoinTime || (existing ? existing.firstJoinTime : 0);
        this.entries.set(xuid, {
            xuid: xuid,
            name: pData.name || "",
            lowerName: String(pData.name || "").toLowerCase(),
            historyname: hist,
            lowerHistory: hist.map(n => String(n).toLowerCase()),
            IPs: Array.isArray(pData.IPs) ? pData.IPs.slice() : [],
            clientIDs: Array.isArray(pData.clientIDs) ? pData.clientIDs.slice() : [],
            OnlineTime: pData.OnlineTime || 0,
            lastOnlineTime: pData.lastOnlineTime || 0,
            firstJoinTime: firstJoin,
            lastOs: pData.lastOs || "",
            loginCount: pData.loginCount || 0,
            notesCount: Array.isArray(pData.notes) ? pData.notes.length : 0
        });
    },
    get: function (xuid) {
        return this.entries.get(xuid) || null;
    },
    search: function (keyword, mode = "all") {
        let q = String(keyword || "").trim().toLowerCase();
        if (!q) return [];
        let res = [];
        for (let e of this.entries.values()) {
            let hit = false;
            if (mode === "name" || mode === "all") {
                if (e.lowerName.includes(q) || e.lowerHistory.some(h => h.includes(q))) hit = true;
            }
            if (!hit && (mode === "xuid" || mode === "all")) {
                if (e.xuid.toLowerCase().includes(q)) hit = true;
            }
            if (!hit && (mode === "ip" || mode === "all")) {
                if (e.IPs.some(ip => String(ip).toLowerCase().includes(q))) hit = true;
            }
            if (!hit && (mode === "cid" || mode === "all")) {
                if (e.clientIDs.some(c => String(c).toLowerCase().includes(q))) hit = true;
            }
            if (hit) res.push(e);
        }
        res.sort((a, b) => (b.lastOnlineTime || 0) - (a.lastOnlineTime || 0));
        return res;
    },
    findExactName: function (name) {
        let lower = String(name || "").trim().toLowerCase();
        if (!lower) return null;
        for (let e of this.entries.values()) {
            if (e.lowerName === lower) return e;
        }
        for (let e of this.entries.values()) {
            if (e.lowerHistory.includes(lower)) return e;
        }
        return null;
    },
    findAlts: function (xuid) {
        let target = this.entries.get(xuid) || pdbGet(xuid);
        if (!target) return { sameIp: [], sameCid: [] };
        let targetIps = new Set((target.IPs || []).filter(ip => ip && !isLocalIp(ip) && !isExemptIp(ip)));
        let targetCids = new Set((target.clientIDs || []).filter(c => !!c));
        let sameIp = [];
        let sameCid = [];
        for (let e of this.entries.values()) {
            if (e.xuid === xuid) continue;
            if (targetIps.size > 0 && e.IPs.some(ip => targetIps.has(ip))) sameIp.push(e);
            if (targetCids.size > 0 && e.clientIDs.some(c => targetCids.has(c))) sameCid.push(e);
        }
        sameIp.sort((a, b) => (b.lastOnlineTime || 0) - (a.lastOnlineTime || 0));
        sameCid.sort((a, b) => (b.lastOnlineTime || 0) - (a.lastOnlineTime || 0));
        return { sameIp: sameIp, sameCid: sameCid };
    },
    getSorted: function (type) {
        let list = Array.from(this.entries.values());
        if (type === "onlineTime") {
            list.sort((a, b) => (b.OnlineTime || 0) - (a.OnlineTime || 0));
        } else if (type === "recent7d") {
            let cutoff = Date.now() - 7 * 86400000;
            list = list.filter(e => e.firstJoinTime >= cutoff);
            list.sort((a, b) => (b.firstJoinTime || 0) - (a.firstJoinTime || 0));
        } else if (type === "noted") {
            list = list.filter(e => e.notesCount > 0);
            list.sort((a, b) => (b.lastOnlineTime || 0) - (a.lastOnlineTime || 0));
        } else {
            list.sort((a, b) => (b.lastOnlineTime || 0) - (a.lastOnlineTime || 0));
        }
        return list;
    }
};

function pdbSet(xuid, pData) {
    if (!pdbKV || !xuid || !pData) return;
    pdbKV.set(xuid, JSON.stringify(pData));
    PdbIndex.upsert(xuid, pData);
}

if (config.get("playerDatabase") && config.get("playerDatabase").enabled) {
    PdbIndex.build();
}

let csvLogQueue = [];

function csvLog(event, playerStr, dataStr) {
    let tm = system.getTimeObj();
    let today = `${tm.Y}-${String(tm.M).padStart(2, '0')}-${String(tm.D).padStart(2, '0')}`;
    let time = `${String(tm.h).padStart(2, '0')}:${String(tm.m).padStart(2, '0')}:${String(tm.s).padStart(2, '0')}`;

    let escape = (str) => {
        if (str == null) return '""';
        str = String(str).replace(/"/g, '""');
        return `"${str}"`;
    };

    csvLogQueue.push({
        today: today,
        line: `${escape(time)},${escape(playerStr)},${escape(event)},${escape(dataStr)}`
    });
}

let currentTick = 0;
let lastOnlineTimeCalcTimestamp = Date.now();
let tpaQueue = {};
let tprCooldowns = {};
let activeTprs = {};
const spectateBackup = {};

const TPS_HISTORY_SIZE = 12000;
let tickTimestamps = new Array(TPS_HISTORY_SIZE);
let tickIndex = 0;
let tickTotalCount = 0;

function safeFormula(formulaStr, allowedVars, defaultFormula, configGroup, subKey, formulaKey) {
    if (typeof formulaStr !== "string" || formulaStr.trim() === "") return defaultFormula;
    let stripped = formulaStr.replace(/Math\.(pow|sqrt|abs|floor|ceil|min|max|E|PI)/g, "");
    for (let v of allowedVars) {
        stripped = stripped.replace(new RegExp("\\b" + v + "\\b", "g"), "");
    }
    stripped = stripped.replace(/[\d\s\+\-\*\/\%\(\)\.,]/g, "");

    if (stripped.length > 0) {
        logger.warn(`安全沙盒：拦截到注入或无法识别的内容！(归属: ${configGroup}) 将纠正为默认值。`);
        let cfgObj = config.get(configGroup);
        if (cfgObj) {
            let key = formulaKey || "costFormula";
            if (subKey) {
                if (!cfgObj[subKey] || typeof cfgObj[subKey] !== "object") cfgObj[subKey] = {};
                cfgObj[subKey][key] = defaultFormula;
            } else {
                cfgObj[key] = defaultFormula;
            }
            config.set(configGroup, cfgObj);
        }
        return defaultFormula;
    }
    return formulaStr;
}

const Formulas = {
    tprCost: null, tpaCost: null, warpCost: null, suicideCost: null, backCost: null,
    homeAddCost: null, homeGoCost: null, homePublishCost: null, tpsCost: null,
    update: function () {
        const tprF = safeFormula(config.get("tpr").costFormula, ["count"], DEFAULT_CONFIG.tpr.costFormula, "tpr");
        const tpaF = safeFormula(config.get("tpa").costFormula, ["count"], DEFAULT_CONFIG.tpa.costFormula, "tpa");
        const warpF = safeFormula(config.get("warp").costFormula, ["count"], DEFAULT_CONFIG.warp.costFormula, "warp");
        const suicideF = safeFormula(config.get("suicide").costFormula, ["count"], DEFAULT_CONFIG.suicide.costFormula, "suicide");
        const backF = safeFormula(config.get("back").costFormula, ["count", "index"], DEFAULT_CONFIG.back.costFormula, "back");
        const tpsF = safeFormula(config.get("tps").costFormula, ["count"], DEFAULT_CONFIG.tps.costFormula, "tps");

        const homeCfg = config.get("home") || {};
        const homePublishCfg = (homeCfg.publish && typeof homeCfg.publish === "object") ? homeCfg.publish : {};
        const homeAddF = safeFormula(homeCfg.addCostFormula, ["count"], DEFAULT_CONFIG.home.addCostFormula, "home", null, "addCostFormula");
        const homeGoF = safeFormula(homeCfg.goCostFormula, ["count"], DEFAULT_CONFIG.home.goCostFormula, "home", null, "goCostFormula");
        const homePubF = safeFormula(homePublishCfg.costFormula, ["days"], DEFAULT_CONFIG.home.publish.costFormula, "home", "publish", "costFormula");

        this.tprCost = this._buildFunc(["count"], tprF);
        this.tpaCost = this._buildFunc(["count"], tpaF);
        this.warpCost = this._buildFunc(["count"], warpF);
        this.suicideCost = this._buildFunc(["count"], suicideF);
        this.backCost = this._buildFunc(["count", "index"], backF);
        this.tpsCost = this._buildFunc(["count"], tpsF);

        this.homeAddCost = this._buildFunc(["count"], homeAddF);
        this.homeGoCost = this._buildFunc(["count"], homeGoF);
        this.homePublishCost = this._buildFunc(["days"], homePubF);
    },
    _buildFunc: function (args, formulaStr) {
        try { return new Function(...args, "return (" + formulaStr + ");"); }
        catch (e) { return function () { return 0; }; }
    }
};
Formulas.update();

function tr(player, key, obj) {
    let langs = dataDb.init("playerLangs", {});
    let locale = (player && player.xuid) ? (langs[player.xuid] || config.get("language")) : config.get("language");
    return obj ? i18n.trl(locale, key, obj) : i18n.trl(locale, key);
}

function sendMsg(player, key, obj) {
    let msg = PREFIX + tr(player, key, obj);
    if (player && player.tell) player.tell(msg);
    else logger.info(msg.replace(/§[0-9a-fk-or]/g, ""));
}

function getPureIp(ipStr) {
    if (!ipStr) return "";
    let s = String(ipStr).trim();

    if (s.charAt(0) === "[") {
        let end = s.indexOf("]");
        if (end > 0) return s.slice(1, end);
    }

    if (s.indexOf(":") !== s.lastIndexOf(":")) return s;
    let i = s.indexOf(":");
    return i === -1 ? s : s.slice(0, i);
}

function isLocalIp(ipStr) {
    if (!ipStr) return false;

    return /^(127\.0\.0\.1|::1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2[0-9]|3[0-1])\.\d+\.\d+)$/.test(ipStr);
}

function ipToV4Int(ipStr) {
    let parts = ipStr.split(".");
    if (parts.length !== 4) return null;
    let val = 0;
    for (let i = 0; i < 4; i++) {
        if (!/^\d{1,3}$/.test(parts[i])) return null;
        let n = parseInt(parts[i], 10);
        if (n > 255) return null;
        val = val * 256 + n;
    }
    return val;
}

function ipToV6Words(ipStr) {
    let s = ipStr;
    if (s.indexOf(".") !== -1) {
        let colon = s.lastIndexOf(":");
        if (colon === -1) return null;
        let v4 = ipToV4Int(s.slice(colon + 1));
        if (v4 === null) return null;
        s = s.slice(0, colon + 1) + Math.floor(v4 / 65536).toString(16) + ":" + (v4 % 65536).toString(16);
    }
    let halves = s.split("::");
    if (halves.length > 2) return null;
    let head = halves[0] ? halves[0].split(":") : [];
    let tail = (halves.length === 2 && halves[1]) ? halves[1].split(":") : [];
    let groups;
    if (halves.length === 1) {
        groups = head;
    } else {
        let missing = 8 - head.length - tail.length;
        if (missing < 0) return null;
        groups = head.concat(new Array(missing).fill("0"), tail);
    }
    if (groups.length !== 8) return null;
    let words = [];
    for (let i = 0; i < 8; i++) {
        if (!/^[0-9a-fA-F]{1,4}$/.test(groups[i])) return null;
        words.push(parseInt(groups[i], 16));
    }
    return words;
}

function ipInCidr(ipStr, rule) {
    let ruleStr = String(rule).trim();
    if (!ruleStr) return false;
    let slash = ruleStr.indexOf("/");
    let base = slash === -1 ? ruleStr : ruleStr.slice(0, slash);
    let bits = slash === -1 ? -1 : parseInt(ruleStr.slice(slash + 1), 10);

    let ip4 = ipToV4Int(ipStr);
    let base4 = ipToV4Int(base);
    if (ip4 !== null && base4 !== null) {
        if (bits === -1) return ip4 === base4;
        if (!(bits >= 0 && bits <= 32)) return false;
        if (bits === 0) return true;
        if (bits === 32) return ip4 === base4;
        let shift = 32 - bits;
        return (ip4 >>> shift) === (base4 >>> shift);
    }

    let ip6 = ipToV6Words(ipStr);
    let base6 = ipToV6Words(base);
    if (ip6 !== null && base6 !== null) {
        if (bits === -1) {
            for (let i = 0; i < 8; i++) if (ip6[i] !== base6[i]) return false;
            return true;
        }
        if (!(bits >= 0 && bits <= 128)) return false;
        let full = Math.floor(bits / 16);
        for (let i = 0; i < full; i++) if (ip6[i] !== base6[i]) return false;
        let rem = bits % 16;
        if (rem === 0) return true;
        let mask = (0xFFFF << (16 - rem)) & 0xFFFF;
        return (ip6[full] & mask) === (base6[full] & mask);
    }

    return false;
}

function isExemptIp(ipStr) {
    let list = config.get("ban").exemptIps || [];
    for (let i = 0; i < list.length; i++) {
        if (ipInCidr(ipStr, list[i])) return true;
    }
    return false;
}

function isValidExemptRule(rule) {
    let s = String(rule || "").trim();
    if (!s) return false;
    let slash = s.indexOf("/");
    let base = slash === -1 ? s : s.slice(0, slash);
    let bitsStr = slash === -1 ? "" : s.slice(slash + 1);
    if (slash !== -1 && !/^\d{1,3}$/.test(bitsStr)) return false;
    let bits = slash === -1 ? -1 : parseInt(bitsStr, 10);
    if (ipToV4Int(base) !== null) return bits === -1 || (bits >= 0 && bits <= 32);
    if (ipToV6Words(base) !== null) return bits === -1 || (bits >= 0 && bits <= 128);
    return false;
}

function getExemptIps() {
    let banCfg = config.get("ban") || {};
    return Array.isArray(banCfg.exemptIps) ? banCfg.exemptIps.slice() : [];
}

function addExemptIp(rule, operator) {
    let r = String(rule || "").trim();
    if (!isValidExemptRule(r)) return { ok: false, reason: "invalid" };
    let banCfg = config.get("ban") || {};
    let list = Array.isArray(banCfg.exemptIps) ? banCfg.exemptIps.slice() : [];
    if (list.includes(r)) return { ok: false, reason: "duplicate" };
    list.push(r);
    banCfg.exemptIps = list;
    config.set("ban", banCfg);
    csvLog("BanExempt", operator || "System", "Added " + r);
    return { ok: true, rule: r, total: list.length };
}

function removeExemptIp(rule, operator) {
    let r = String(rule || "").trim();
    let banCfg = config.get("ban") || {};
    let list = Array.isArray(banCfg.exemptIps) ? banCfg.exemptIps.slice() : [];
    let idx = list.indexOf(r);
    if (idx === -1) return { ok: false, reason: "not_found" };
    list.splice(idx, 1);
    banCfg.exemptIps = list;
    config.set("ban", banCfg);
    csvLog("BanExempt", operator || "System", "Removed " + r);
    return { ok: true, rule: r, total: list.length };
}

function fmtTime(ts, player) {
    if (!ts) return tr(player || null, "general.unknown");
    let t = new Date(ts);
    if (isNaN(t.getTime())) return tr(player || null, "general.unknown");
    let pad = (n) => (n < 10 ? "0" + n : "" + n);
    return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())} ${pad(t.getHours())}:${pad(t.getMinutes())}:${pad(t.getSeconds())}`;
}

function getDimName(player, dimid) {
    let d = Number(dimid);
    if (d === 0 || d === 1 || d === 2) return tr(player, "back.dim_" + d);
    return tr(player, "general.dim_other", { dim: dimid });
}

function getGameModeName(player, mode) {
    let m = Number(mode);
    if (m === 0 || m === 1 || m === 2 || m === 6) return tr(player, "general.gm." + m);
    return tr(player, "general.gm.unknown");
}

function getPlayerBalanceByXuid(xuid, onlinePlayer) {
    let eco = config.get("economy");
    if (eco.type === "llmoney") {
        return Math.floor(money.get(xuid) || 0);
    }
    if (onlinePlayer) {
        let score = onlinePlayer.getScore(eco.sbName);
        return Math.floor((typeof score === "number" && !isNaN(score)) ? score : 0);
    }
    let idInfo = data.fromXuid(xuid);
    if (!idInfo || !idInfo.uuid) return null;
    let offlineScore = mc.getPlayerScore(idInfo.uuid, eco.sbName);
    return Math.floor((offlineScore === null || isNaN(offlineScore)) ? 0 : offlineScore);
}

function sendConfirmForm(player, title, content, onConfirm, onCancel) {
    let fm = mc.newSimpleForm()
        .setTitle(title)
        .setContent(content || "")
        .addButton(tr(player, "general.confirm"))
        .addButton(tr(player, "general.cancel"));
    player.sendForm(fm, (pl, id) => {
        if (id === 0) {
            if (onConfirm) onConfirm(pl);
        } else if (onCancel) {
            onCancel(pl);
        }
    });
}

function sendPagedSimpleForm(player, opts) {
    let items = opts.items || [];
    let pageSize = opts.pageSize || 15;
    let totalPages = Math.max(1, Math.ceil(items.length / pageSize));
    let page = Math.max(0, Math.min(opts.page || 0, totalPages - 1));
    let headerButtons = opts.headerButtons || [];

    let title = totalPages > 1
        ? tr(player, "general.page_title", { title: opts.title, page: page + 1, total: totalPages })
        : opts.title;

    let fm = mc.newSimpleForm().setTitle(title);
    if (opts.content !== undefined && opts.content !== null) fm.setContent(opts.content);

    let actions = [];
    for (let i = 0; i < headerButtons.length; i++) {
        let hb = headerButtons[i];
        if (hb.image) fm.addButton(hb.text, hb.image);
        else fm.addButton(hb.text);
        actions.push({ type: "header", fn: hb.onClick });
    }

    let start = page * pageSize;
    let end = Math.min(items.length, start + pageSize);
    for (let i = start; i < end; i++) {
        let rendered = opts.renderItem(items[i], i, player);
        if (typeof rendered === "object" && rendered !== null) {
            if (rendered.image) fm.addButton(rendered.text, rendered.image);
            else fm.addButton(rendered.text);
        } else {
            fm.addButton(String(rendered));
        }
        actions.push({ type: "item", item: items[i], index: i });
    }

    if (page > 0) {
        fm.addButton(tr(player, "general.page_prev"));
        actions.push({ type: "page", targetPage: page - 1 });
    }
    if (page < totalPages - 1) {
        fm.addButton(tr(player, "general.page_next"));
        actions.push({ type: "page", targetPage: page + 1 });
    }
    if (opts.onBack) {
        fm.addButton(tr(player, "general.back"));
        actions.push({ type: "back" });
    }

    player.sendForm(fm, (pl, id) => {
        if (id == null) return;
        let act = actions[id];
        if (act.type === "header") {
            if (act.fn) act.fn(pl, page);
        } else if (act.type === "item") {
            if (opts.onSelect) opts.onSelect(pl, act.item, act.index, page);
        } else if (act.type === "page") {
            sendPagedSimpleForm(pl, Object.assign({}, opts, { page: act.targetPage }));
        } else if (act.type === "back") {
            opts.onBack(pl);
        }
    });
}

const Util = {
    getTodayStr: function () {
        let tm = system.getTimeObj();
        return `${tm.Y}-${String(tm.M).padStart(2, '0')}-${String(tm.D).padStart(2, '0')}`;
    },
    getCount: function (dbKey, xuid) {
        let today = this.getTodayStr();
        let dbObj = dataDb.init(dbKey, {});
        let record = dbObj[xuid];
        if (!record || record.date !== today) return 0;
        return record.count;
    },
    addCount: function (dbKey, xuid) {
        let today = this.getTodayStr();
        let counts = dataDb.init(dbKey, {});
        counts[xuid] = { date: today, count: this.getCount(dbKey, xuid) + 1 };
        dataDb.set(dbKey, counts);
    },
    acceptsTpa: function (xuid) {
        let settings = dataDb.init("tpaSettings", {});
        return settings[xuid] !== false;
    },
    hasPendingRequest: function (senderXuid) {
        for (let target in tpaQueue) {
            for (let req of tpaQueue[target]) {
                if (req.senderXuid === senderXuid) return true;
            }
        }
        return false;
    }
};

const Eco = {
    cfg: config.get("economy"),
    getSpecific: function (player, sbName) {
        if (sbName === "llmoney") return money.get(player.xuid) || 0;
        let s = player.getScore(sbName);
        return (typeof s === 'number' && !isNaN(s)) ? s : 0;
    },
    get: function (player) {
        return this.getSpecific(player, this.cfg.type === "llmoney" ? "llmoney" : this.cfg.sbName);
    },

    _safeSetScore: function (player, amount) {
        let res = player.setScore(this.cfg.sbName, amount);
        if (res === false) {

            res = player.setScore(this.cfg.sbName, amount);
        }
        return res === true;
    },

    set: function (player, amount) {
        amount = Math.floor(amount);
        if (this.cfg.type === "llmoney") return money.set(player.xuid, amount);
        else return this._safeSetScore(player, amount);
    },
    reduce: function (player, amount) {
        amount = Math.floor(amount);
        if (amount <= 0) return true;
        let current = this.get(player);
        if (current < amount) return false;
        if (this.cfg.type === "llmoney") return money.reduce(player.xuid, amount);
        else return this._safeSetScore(player, current - amount);
    },
    add: function (player, amount) {
        amount = Math.floor(amount);
        if (amount <= 0) return true;
        if (this.cfg.type === "llmoney") return money.add(player.xuid, amount);
        else return this._safeSetScore(player, this.get(player) + amount);
    }
};

function checkWordFilter(text) {
    let wfConfig = config.get("wordFilter");
    if (!wfConfig || !wfConfig.enabled) return true;
    let words = wfConfig.words || [];
    let lowerText = text.toLowerCase();
    for (let word of words) {
        if (lowerText.includes(word.toLowerCase())) return false;
    }
    return true;
}

mc.listen("onTick", () => {
    currentTick++;

    tickTimestamps[tickIndex] = Date.now();
    tickIndex = (tickIndex + 1) % TPS_HISTORY_SIZE;
    tickTotalCount++;

    if (currentTick % 100 === 0 && csvLogQueue.length > 0) {
        let grouped = {};
        while (csvLogQueue.length > 0) {
            let item = csvLogQueue.shift();
            if (!grouped[item.today]) grouped[item.today] = [];
            grouped[item.today].push(item.line);
        }
        for (let date in grouped) {
            let path = LOG_PATH + `/${date}.csv`;
            if (!File.exists(path)) {
                File.writeLine(path, "Time,Player,Event,Data");
            }
            File.writeLine(path, grouped[date].join("\n"));
        }
    }

    if (currentTick % 20 === 0) {
        for (let targetXuid in tpaQueue) {
            let queue = tpaQueue[targetXuid];
            for (let i = queue.length - 1; i >= 0; i--) {
                let req = queue[i];
                if (currentTick >= req.expireTick) {
                    let senderPlayer = mc.getPlayer(req.senderXuid);
                    let targetPlayer = mc.getPlayer(targetXuid);
                    if (targetPlayer) sendMsg(targetPlayer, "tpa.expired.target", { name: req.senderName });
                    if (senderPlayer) {
                        let currentCount = Util.getCount("tpaCounts", req.senderXuid);
                        let countForRefund = currentCount > 0 ? currentCount - 1 : 0;
                        let baseCost = Formulas.tpaCost(countForRefund);
                        let refund = Math.floor(baseCost * config.get("tpa").refundRate);

                        if (refund > 0) {
                            Eco.add(senderPlayer, refund);
                            sendMsg(senderPlayer, "tpa.expired.sender.refund", { name: req.targetName, refund: refund });
                        } else {
                            sendMsg(senderPlayer, "tpa.expired.sender.norefund", { name: req.targetName });
                        }
                    }
                    queue.splice(i, 1);
                }
            }
        }
    }

    for (let xuid in activeTprs) {
        let task = activeTprs[xuid];
        let pl = mc.getPlayer(xuid);
        if (!pl) {
            delete activeTprs[xuid];
            continue;
        }

        let cfg = config.get("tpr");
        let dimCfg = cfg.dimensions[task.dimid.toString()];

        task.ticks++;

        if (task.ticks > cfg.maxWaitSeconds * 20) {
            abortTpr(pl, task, "tpr.timeout");
            csvLog("TPR", pl.realName, `TPR timeout after ${cfg.maxWaitSeconds}s, refunded`);
            continue;
        }

        if (task.ticks % 100 === 0) pl.addEffect(27, 20 * cfg.maxWaitSeconds, 1, false);

        if (task.ticks < Math.ceil(cfg.loadDelayMs / 50) || task.ticks % 10 !== 0) continue;

        let x = task.targetX;
        let z = task.targetZ;
        let minY = (task.dimid === 0) ? -64 : 0;

        let isFullyLoaded = true;
        let safeY = -1;
        let foundSolid = false;
        let isSafe = false;
        let airCount = 0;

        for (let y = dimCfg.maxY; y >= minY; y--) {
            let block = mc.getBlock(x, y, z, task.dimid);

            if (!block) {
                isFullyLoaded = false;
                break;
            }

            if (block.isAir || isPassable(block)) {
                airCount++;
                continue;
            }

            foundSolid = true;

            if (airCount >= 2) {
                if (isSafeSurface(block)) {
                    safeY = y;
                    isSafe = true;
                }
                break;
            }
            airCount = 0;
        }

        if (!isFullyLoaded) continue;

        if (foundSolid && isSafe) {
            delete activeTprs[xuid];
            pl.removeEffect(27);
            pl.teleport(x + 0.5, safeY + 1, z + 0.5, task.dimid);
            sendMsg(pl, "tpr.success", { x: x, y: safeY + 1, z: z, cost: task.cost });
            csvLog("TPR", pl.realName, `TPR success to ${x}, ${safeY + 1}, ${z}`);
        } else {
            task.attempt++;
            if (task.attempt > cfg.maxAttempts) {
                abortTpr(pl, task, "tpr.failed");
                csvLog("TPR", pl.realName, `TPR failed after ${cfg.maxAttempts} attempts, refunded`);
            } else {
                let next = pickTprTarget(dimCfg);
                task.targetX = next.x;
                task.targetZ = next.z;
                launchTprFlight(pl, cfg, dimCfg);
            }
        }
    }

    if (currentTick % 1200 === 0) {
        let pubContent = pubHomeDb.read();
        if (pubContent) {
            let pubObj = JSON.parse(pubContent);
            let modified = false;
            let currentMs = Date.now();
            for (let pubId in pubObj) {
                if (currentMs >= pubObj[pubId].expireTime) {
                    delete pubObj[pubId];
                    modified = true;
                }
            }
            if (modified) pubHomeDb.write(JSON.stringify(pubObj, null, 4));
        }

        let pDbCfg = config.get("playerDatabase");
        if (pDbCfg && pDbCfg.enabled) {
            let now = Date.now();
            let inc = 1.05;
            let tpsCfg = config.get("tps");
            if (tpsCfg && tpsCfg.enabled) {
                if (lastOnlineTimeCalcTimestamp > 0) {
                    inc = (now - lastOnlineTimeCalcTimestamp) / 60000;
                }
            }
            lastOnlineTimeCalcTimestamp = now;

            let players = mc.getOnlinePlayers();
            for (let pl of players) {
                if (pl.isSimulatedPlayer()) continue;
                let data = pdbGet(pl.xuid);
                if (data) {
                    data.OnlineTime = Math.round(((data.OnlineTime || 0) + inc) * 100) / 100;
                    pdbSet(pl.xuid, data);
                }
            }

            if (pDbCfg.autoBackup) {
                let lastBackup = dataDb.init("lastPdbBackup", 0);
                if (now - lastBackup >= (pDbCfg.backupIntervalDays || 1) * 86400000) {
                    let keys = pdbKV.listKey();
                    let exportObj = {};
                    for (let k of keys) {
                        let raw = pdbKV.get(k);
                        if (raw) exportObj[k] = JSON.parse(raw);
                    }
                    let dir = DIR_PATH + "/export";
                    if (!File.exists(dir)) File.mkdir(dir);
                    File.writeTo(dir + `/playerdatabase_autobackup_${Util.getTodayStr()}.json`, JSON.stringify(exportObj, null, 4));
                    let maxBackups = pDbCfg.maxBackupFiles || 0;
                    if (maxBackups > 0) {
                        let files = (File.getFilesList(dir) || []).filter(f => f.startsWith("playerdatabase_autobackup_") && f.endsWith(".json")).sort();
                        while (files.length > maxBackups) {
                            let oldest = files.shift();
                            File.delete(dir + "/" + oldest);
                        }
                    }
                    dataDb.set("lastPdbBackup", now);
                    logger.info("玩家数据库已按计划完成自动备份。");
                }
            }
        }
    }
});

mc.listen("onPlayerDie", (player, source) => {
    if (activeTprs[player.xuid]) {
        player.removeEffect(27);
        delete activeTprs[player.xuid];
    }
    if (player.isSimulatedPlayer() || !config.get("back").enabled) return;
    let pos = player.pos;
    let records = deathDb.get(player.xuid) || [];
    records.unshift({ x: pos.x, y: pos.y, z: pos.z, dimid: pos.dimid, time: system.getTimeStr() });

    let max = config.get("back").maxDeathRecords;
    if (records.length > max) records = records.slice(0, max);
    deathDb.set(player.xuid, records);
});

mc.listen("onPreJoin", (player) => {
    if (config.get("ban").enabled) {
        logger.info(`开始进行 ${player.name} 本地黑名单检查 (PreJoin)`);
        let ip = getPureIp(player.ip);
        let res = checkLocalBan(player.xuid, player.name, ip, null);

        if (res.banned) {
            logger.info(`${player.name} 本地黑名单检查不通过: ${res.reason}`);
            csvLog("BanCheck", "System", `${player.name} failed local ban check: ${res.reason}`);

            if (config.get("playerDatabase") && config.get("playerDatabase").enabled) {
                let pData = pdbGet(player.xuid);
                if (pData) {
                    let modified = false;

                    if (pData.name !== player.name) {
                        if (!pData.historyname) pData.historyname = [];
                        if (!pData.historyname.includes(pData.name)) pData.historyname.push(pData.name);
                        pData.name = player.name;
                        modified = true;
                    }
                    if (ip && (typeof isLocalIp === 'undefined' || !isLocalIp(ip)) && (!pData.IPs || !pData.IPs.includes(ip))) {
                        if (!pData.IPs) pData.IPs = [];
                        pData.IPs.push(ip);
                        modified = true;
                    }
                    if (modified) pdbSet(player.xuid, pData);
                }
            }

            player.kick(tr(player, "ban.kick.local", { reason: res.reason }));
            return false;
        } else {
            logger.info(`${player.name} 本地黑名单检查通过`);
            csvLog("BanCheck", "System", `${player.name} passed local ban check`);
        }
    }
});

mc.listen("onJoin", (player) => {
    if (player.isSimulatedPlayer()) return;

    let joinXuid = player.xuid;
    let joinName = player.realName;
    let dv = player.getDevice();
    let clientId = dv ? dv.clientId : null;
    let ip = getPureIp(dv ? dv.ip : player.ip);

    if (config.get("playerDatabase") && config.get("playerDatabase").enabled) {
        let xuid = joinXuid;
        let pData = pdbGet(xuid);
        let realName = joinName;
        let nowMs = Date.now();
        let osStr = (dv && dv.os) ? dv.os : "";

        let isNew = false;
        if (!pData) {
            isNew = true;
            pData = {
                name: realName,
                historyname: [],
                IPs: [],
                clientIDs: [],
                OnlineTime: 0,
                lastOnlineTime: nowMs,
                firstJoinTime: nowMs,
                lastOs: osStr,
                loginCount: 1,
                notes: [],
                banHistory: []
            };
        } else {
            if (!pData.historyname) pData.historyname = [];
            if (!pData.IPs) pData.IPs = [];
            if (!pData.clientIDs) pData.clientIDs = [];
            if (pData.OnlineTime == null) pData.OnlineTime = 0;
            if (!pData.firstJoinTime) {
                let idxEntry = PdbIndex.get(xuid);
                pData.firstJoinTime = (idxEntry && idxEntry.firstJoinTime) ? idxEntry.firstJoinTime : (pData.lastOnlineTime || nowMs);
            }
            if (!Array.isArray(pData.notes)) pData.notes = [];
            if (!Array.isArray(pData.banHistory)) pData.banHistory = [];
            if (osStr) pData.lastOs = osStr;
            pData.loginCount = (pData.loginCount || 0) + 1;
            pData.lastOnlineTime = nowMs;

            if (pData.name !== realName) {
                if (!pData.historyname.includes(pData.name)) pData.historyname.push(pData.name);
                pData.name = realName;
            }
        }

        if (ip && (typeof isLocalIp === 'undefined' || !isLocalIp(ip)) && !pData.IPs.includes(ip)) pData.IPs.push(ip);
        if (clientId && !pData.clientIDs.includes(clientId)) pData.clientIDs.push(clientId);

        pdbSet(xuid, pData);

        if (isNew) {
            let regData = JSON.parse(regDb.read() || '{"total":0,"records":{}}');
            regData.total = (regData.total || 0) + 1;
            let tm = system.getTimeObj();
            let dateStr = `${tm.Y}-${String(tm.M).padStart(2, '0')}-${String(tm.D).padStart(2, '0')}`;
            let timeStr = `${String(tm.h).padStart(2, '0')}:${String(tm.m).padStart(2, '0')}:${String(tm.s).padStart(2, '0')}`;
            if (!regData.records) regData.records = {};
            regData.records[xuid] = {
                name: realName,
                date: dateStr,
                time: timeStr,
                ts: Date.now()
            };
            regDb.write(JSON.stringify(regData, null, 4));
        }
    }

    if (config.get("ban").enabled) {
        logger.info(`开始进行 ${player.realName} 本地深度黑名单检查`);
        let res = checkLocalBan(player.xuid, player.realName, ip, clientId);
        if (res.banned) {
            logger.info(`${player.realName} 本地深度黑名单检查不通过: ${res.reason}`);
            csvLog("BanCheck", "System", `${player.realName} failed local deep ban check: ${res.reason}`);
            player.kick(tr(player, "ban.kick.local", { reason: res.reason }));
            return;
        } else {
            logger.info(`${player.realName} 本地深度黑名单检查通过`);
            csvLog("BanCheck", "System", `${player.realName} passed local deep ban check`);
        }

        checkCloudBan(joinXuid, joinName, ip, clientId, (banned, reason) => {
            if (banned) {
                let p = mc.getPlayer(joinXuid);
                if (p) p.kick(tr(p, "ban.kick.cloud", { reason: reason }));

                if (config.get("ban").cloudRecordToLocal) {
                    addLocalBan({ xuid: joinXuid, name: joinName, ip: ip, clientId: clientId }, "Cloud Ban: " + reason, null);
                }
            }
        });
    }

    let initOff = JSON.parse(offlineDb.read() || "{}");
    if (Array.isArray(initOff[joinXuid]) && initOff[joinXuid].length > 0) {
        setTimeout(() => {
            let p = mc.getPlayer(joinXuid);
            if (!p) return;
            let latestOff = JSON.parse(offlineDb.read() || "{}");
            let records = latestOff[joinXuid];
            if (!Array.isArray(records) || records.length === 0) return;
            for (let r of records) {
                if (r.amount > 0) {
                    Eco.add(p, r.amount);
                    p.tell(PREFIX + tr(p, "eco.offline.receive", { amount: r.amount, sender: r.senderName, time: r.time, note: r.note || tr(p, "general.none") }));
                } else if (r.amount < 0) {
                    let absAmt = Math.abs(r.amount);
                    let current = Eco.get(p);
                    Eco.set(p, current + r.amount);
                    p.tell(PREFIX + tr(p, "eco.offline.deduct", { amount: absAmt, sender: r.senderName, time: r.time, note: r.note || tr(p, "general.none") }));
                } else if (r.amount === 0) {
                    p.tell(PREFIX + tr(p, "eco.offline.notify", { sender: r.senderName, time: r.time, note: r.note || tr(p, "general.none") }));
                }
            }
            delete latestOff[joinXuid];
            offlineDb.write(JSON.stringify(latestOff, null, 4));
        }, 3000);
    }

    if (config.get("notice").enabled) {
        setTimeout(() => {
            let p = mc.getPlayer(joinXuid);
            if (p) {
                let currentNotice = config.get("notice").content;
                let noticeHash = data.toMD5(currentNotice);
                let reads = dataDb.init("noticeReads", {});
                if (reads[p.xuid] !== noticeHash) {
                    sendNoticeForm(p, currentNotice, noticeHash, false);
                }
            }
        }, 5000);
    }
});

mc.listen("onLeft", (player) => {
    if (activeTprs[player.xuid]) delete activeTprs[player.xuid];
    if (spectateBackup[player.xuid]) delete spectateBackup[player.xuid];
    if (player.isSimulatedPlayer() || !config.get("playerDatabase").enabled) return;
    let pData = pdbGet(player.xuid);
    if (pData) {
        pData.lastOnlineTime = Date.now();
        pdbSet(player.xuid, pData);
    }
});

mc.listen("onServerStarted", () => {
    registerLangCommands();
    registerMoneyCommands();
    if (config.get("tpr").enabled) registerTprCommands();
    if (config.get("tpa").enabled) registerTpaCommands();
    if (config.get("warp").enabled) registerWarpCommands();
    if (config.get("suicide").enabled) registerSuicideCommands();
    if (config.get("back").enabled) registerBackCommands();
    if (config.get("home").enabled) registerHomeCommands();
    if (config.get("tps").enabled) registerTpsCommands();
    if (config.get("ban").enabled) registerBanCommands();
    if (config.get("notice").enabled) registerNoticeCommand();

    if (config.get("customCommands") && config.get("customCommands").enabled) {
        registerCusCmdSys();
    }
    if (config.get("playerManage") && config.get("playerManage").enabled) {
        registerPlayerManageCommands();
    }
    if (config.get("playerDatabase") && config.get("playerDatabase").enabled) {
        registerPlayerDatabaseCommand();
    }

    startDynamicMotd();

    whStart();
});

function registerTprCommands() {
    let cmdTpr = mc.newCommand("tpr", "随机传送 / Random Teleport", PermType.Any);
    cmdTpr.overload([]);
    cmdTpr.setCallback((cmd, origin) => {
        if (!origin.player || origin.player.isSimulatedPlayer()) return;
        processTpr(origin.player);
    });
    cmdTpr.setup();
}

function isPassable(block) {
    let t = block.type;
    const passables = ["tallgrass", "double_plant", "yellow_flower", "red_flower", "snow_layer", "brown_mushroom", "red_mushroom", "deadbush", "fern", "vine", "waterlily", "torch", "sign", "lantern", "kelp", "seagrass"];
    for (let p of passables) {
        if (t.includes(p)) return true;
    }
    return false;
}

function isSafeSurface(block) {
    let t = block.type;
    const dangers = ["lava", "water", "fire", "magma", "powder_snow", "cactus", "sweet_berry_bush", "air", "void", "bedrock"];
    for (let d of dangers) {
        if (t.includes(d)) return false;
    }
    return true;
}

function pickTprTarget(dimCfg) {
    return {
        x: Math.floor(Math.random() * (dimCfg.rangeX[1] - dimCfg.rangeX[0] + 1)) + dimCfg.rangeX[0],
        z: Math.floor(Math.random() * (dimCfg.rangeZ[1] - dimCfg.rangeZ[0] + 1)) + dimCfg.rangeZ[0]
    };
}

function refundTpr(player, cost) {
    if (cost <= 0) return;
    Eco.add(player, cost);
    let counts = dataDb.init("tprCounts", {});
    let today = Util.getTodayStr();
    if (counts[player.xuid] && counts[player.xuid].date === today && counts[player.xuid].count > 0) {
        counts[player.xuid].count--;
        dataDb.set("tprCounts", counts);
    }
}

function abortTpr(player, task, msgKey) {
    delete activeTprs[player.xuid];
    player.removeEffect(27);
    player.teleport(task.originalPos.x, task.originalPos.y, task.originalPos.z, task.originalPos.dimid);
    refundTpr(player, task.cost);
    sendMsg(player, msgKey);
}

function launchTprFlight(player, cfg, dimCfg) {
    let task = activeTprs[player.xuid];
    task.ticks = 0;
    player.addEffect(27, 20 * cfg.maxWaitSeconds, 1, false);
    player.teleport(task.targetX + 0.5, dimCfg.maxY, task.targetZ + 0.5, task.dimid);
    player.refreshChunks();
    sendMsg(player, "tpr.searching", { attempt: task.attempt, max: cfg.maxAttempts });
}

function processTpr(player) {
    if (activeTprs[player.xuid]) {
        sendMsg(player, "tpr.already_searching");
        return;
    }

    let cfg = config.get("tpr");
    if (!cfg.enabled) { sendMsg(player, "tpr.disabled"); return; }

    let dimCfg = cfg.dimensions[player.pos.dimid];
    if (!dimCfg || !dimCfg.enabled) { sendMsg(player, "tpr.dim_disabled"); return; }

    let now = Date.now();
    if (tprCooldowns[player.xuid] && now - tprCooldowns[player.xuid] < cfg.cooldownSeconds * 1000) {
        let left = Math.ceil((cfg.cooldownSeconds * 1000 - (now - tprCooldowns[player.xuid])) / 1000);
        sendMsg(player, "tpr.cooldown", { left: left });
        return;
    }

    let count = Util.getCount("tprCounts", player.xuid);
    let cost = Math.floor(Formulas.tprCost(count));
    if (isNaN(cost) || cost < 0) cost = 0;

    if (Eco.get(player) < cost) { sendMsg(player, "tpr.nomoney", { cost: cost }); return; }
    if (!Eco.reduce(player, cost)) { sendMsg(player, "error.deduct"); return; }

    tprCooldowns[player.xuid] = now;
    Util.addCount("tprCounts", player.xuid);

    let dimId = player.pos.dimid;
    let target = pickTprTarget(dimCfg);

    activeTprs[player.xuid] = {
        originalPos: { x: player.pos.x, y: player.pos.y, z: player.pos.z, dimid: dimId },
        dimid: dimId,
        targetX: target.x,
        targetZ: target.z,
        attempt: 1,
        ticks: 0,
        cost: cost
    };

    launchTprFlight(player, cfg, dimCfg);
}

function getAvgTps(expectedSeconds) {
    if (tickTotalCount < 2) return (20.00).toFixed(2);
    let targetIntervals = expectedSeconds * 20;

    let actualIntervals = Math.min(tickTotalCount - 1, targetIntervals, TPS_HISTORY_SIZE - 1);

    let newestIdx = (tickIndex - 1 + TPS_HISTORY_SIZE) % TPS_HISTORY_SIZE;
    let oldestIdx = (tickIndex - 1 - actualIntervals + TPS_HISTORY_SIZE) % TPS_HISTORY_SIZE;

    let dt = (tickTimestamps[newestIdx] - tickTimestamps[oldestIdx]) / 1000.0;
    if (dt <= 0) return (20.00).toFixed(2);

    let tps = actualIntervals / dt;
    return Math.min(20.00, tps).toFixed(2);
}

function getTpsGraph() {
    let graph = "";
    let now = Date.now();
    if (tickTotalCount < 2) return "§8" + "▍".repeat(60);

    let validHistory = Math.min(tickTotalCount, TPS_HISTORY_SIZE);
    let oldestIdx = (tickIndex - validHistory + TPS_HISTORY_SIZE) % TPS_HISTORY_SIZE;
    let oldestTs = tickTimestamps[oldestIdx];

    let currentBucketId = Math.floor(now / 10000);
    let buckets = {};

    let checkLimit = Math.min(tickTotalCount, TPS_HISTORY_SIZE);
    for (let i = 0; i < checkLimit; i++) {
        let idx = (tickIndex - 1 - i + TPS_HISTORY_SIZE) % TPS_HISTORY_SIZE;
        let ts = tickTimestamps[idx];
        if (now - ts > 600000) break;
        let bId = Math.floor(ts / 10000);
        buckets[bId] = (buckets[bId] || 0) + 1;
    }

    for (let i = 0; i < 60; i++) {
        let targetId = (currentBucketId - 60) + i;
        let windowStartTime = targetId * 10000;

        if (oldestTs > windowStartTime || targetId >= currentBucketId) {
            graph += "§8▍";
            continue;
        }

        let tickCount = buckets[targetId] || 0;
        let avg = tickCount / 10;

        if (avg >= 19) graph += "§2▍";
        else if (avg >= 15) graph += "§a▍";
        else if (avg >= 10) graph += "§e▍";
        else if (avg >= 4) graph += "§6▍";
        else graph += "§4▍";
    }
    return graph;
}

function registerTpsCommands() {
    let cfg = config.get("tps");

    if (cfg.playerEnabled) {
        let cmdTps = mc.newCommand("tps", "查询服务器TPS", PermType.Any);
        cmdTps.overload([]);
        cmdTps.setCallback((cmd, origin) => {
            if (!origin.player || origin.player.isSimulatedPlayer()) return;
            let pl = origin.player;
            let cost = Math.floor(Formulas.tpsCost(Util.getCount("tpsCounts", pl.xuid)));
            if (isNaN(cost) || cost < 0) cost = 0;

            if (Eco.get(pl) < cost) {
                sendMsg(pl, "tps.player.nomoney", { cost: cost });
                return;
            }
            if (!Eco.reduce(pl, cost)) {
                sendMsg(pl, "error.deduct");
                return;
            }

            Util.addCount("tpsCounts", pl.xuid);
            let currentTps = getAvgTps(1);
            sendMsg(pl, "tps.player.success", { tps: currentTps, cost: cost });
            csvLog("TPS", pl.realName, "Queried TPS");
        });
        cmdTps.setup();
    }

    let cmdTpsAdmin = mc.newCommand("tpsadmin", "管理员查询TPS状态", PermType.GameMasters);
    cmdTpsAdmin.overload([]);
    cmdTpsAdmin.setCallback((cmd, origin) => {
        let p = origin.player;
        let out = tr(p, "tps.admin.title") +
            tr(p, "tps.admin.current", { tps: getAvgTps(1) }) +
            tr(p, "tps.admin.30s", { tps: getAvgTps(30) }) +
            tr(p, "tps.admin.2m", { tps: getAvgTps(120) }) +
            tr(p, "tps.admin.5m", { tps: getAvgTps(300) }) +
            tr(p, "tps.admin.10m", { tps: getAvgTps(600) }) +
            tr(p, "tps.admin.graph") +
            getTpsGraph();

        if (p) p.tell(out);
        else logger.info("\n" + out.replace(/§[0-9a-fk-or]/g, ""));
    });
    cmdTpsAdmin.setup();
}

function mergeBans(bans) {
    let merged = true;
    while (merged) {
        merged = false;
        for (let i = 0; i < bans.length; i++) {
            for (let j = i + 1; j < bans.length; j++) {
                let b1 = bans[i], b2 = bans[j];
                let intersect = b1.xuids.some(x => b2.xuids.includes(x)) ||
                    b1.names.some(n => b2.names.includes(n)) ||
                    b1.ips.some(ip => b2.ips.includes(ip)) ||
                    b1.clientIds.some(c => b2.clientIds.includes(c));
                if (intersect) {
                    b1.xuids = [...new Set([...b1.xuids, ...b2.xuids])];
                    b1.names = [...new Set([...b1.names, ...b2.names])];
                    b1.ips = [...new Set([...b1.ips, ...b2.ips])];
                    b1.clientIds = [...new Set([...b1.clientIds, ...b2.clientIds])];
                    if (!b1.expireTime || !b2.expireTime) b1.expireTime = null;
                    else b1.expireTime = Math.max(b1.expireTime, b2.expireTime);

                    bans.splice(j, 1);
                    merged = true;
                    break;
                }
            }
            if (merged) break;
        }
    }
    return bans;
}

function checkLocalBan(xuid, name, ip, clientId) {
    let bans = banDb.get("list") || [];
    let isBanned = false;
    let matchedBan = null;
    let now = Date.now();
    let modified = false;

    let useIp = (ip && !isExemptIp(ip)) ? ip : null;

    for (let i = bans.length - 1; i >= 0; i--) {
        let b = bans[i];
        if (b.expireTime && b.expireTime < now) {
            bans.splice(i, 1);
            modified = true;
            continue;
        }

        let match = false;
        if (xuid && b.xuids.includes(xuid)) match = true;
        if (name && b.names.includes(name)) match = true;
        if (useIp && b.ips.includes(useIp)) match = true;
        if (clientId && b.clientIds.includes(clientId)) match = true;

        if (match) {
            isBanned = true;
            matchedBan = b;
            if (xuid && !b.xuids.includes(xuid)) { b.xuids.push(xuid); modified = true; }
            if (name && !b.names.includes(name)) { b.names.push(name); modified = true; }
            if (useIp && !b.ips.includes(useIp)) { b.ips.push(useIp); modified = true; }
            if (clientId && !b.clientIds.includes(clientId)) { b.clientIds.push(clientId); modified = true; }
        }
    }

    if (modified) {
        bans = mergeBans(bans);
        banDb.set("list", bans);
        whInvalidateCache("bans");
    }

    if (isBanned) return { banned: true, reason: matchedBan.reason };
    return { banned: false };
}

function appendBanHistory(xuids, action, operator, days, reason) {
    let pDbCfg = config.get("playerDatabase");
    if (!pDbCfg || !pDbCfg.enabled || !Array.isArray(xuids) || xuids.length === 0) return;
    let unique = [...new Set(xuids.filter(x => !!x))];
    let nowStr = fmtTime(Date.now());
    for (let xuid of unique) {
        let pData = pdbGet(xuid);
        if (!pData) continue;
        if (!Array.isArray(pData.banHistory)) pData.banHistory = [];
        pData.banHistory.unshift({
            action: action,
            time: nowStr,
            operator: operator || "Console",
            days: days || null,
            reason: reason || ""
        });
        if (pData.banHistory.length > 20) pData.banHistory = pData.banHistory.slice(0, 20);
        pdbSet(xuid, pData);
    }
}

function buildActiveBanLookup() {
    let bans = banDb.get("list") || [];
    let now = Date.now();
    let byXuid = new Map();
    let byName = new Map();
    for (let i = 0; i < bans.length; i++) {
        let b = bans[i];
        if (b.expireTime && b.expireTime < now) continue;
        if (b.xuids) {
            for (let x of b.xuids) if (!byXuid.has(x)) byXuid.set(x, b);
        }
        if (b.names) {
            for (let n of b.names) if (!byName.has(n)) byName.set(n, b);
        }
    }
    return {
        find: (xuid, name) => (xuid && byXuid.get(xuid)) || (name && byName.get(name)) || null
    };
}

function findActiveBanByXuidOrName(xuid, name) {
    let bans = banDb.get("list") || [];
    let now = Date.now();
    for (let i = 0; i < bans.length; i++) {
        let b = bans[i];
        if (b.expireTime && b.expireTime < now) continue;
        if (xuid && b.xuids && b.xuids.includes(xuid)) return b;
        if (name && b.names && b.names.includes(name)) return b;
    }
    return null;
}

function addLocalBan(info, reason, durationDays) {
    let bans = banDb.get("list") || [];
    let expire = durationDays ? Date.now() + durationDays * 86400000 : null;

    let cleanArray = (arr) => [...new Set(arr.filter(item => item !== null && item !== undefined && item !== ""))];

    let newBan = {
        id: system.randomGuid(),
        xuids: cleanArray(Array.isArray(info.xuid) ? info.xuid : (info.xuid ? [info.xuid] : [])),
        names: cleanArray(Array.isArray(info.name) ? info.name : (info.name ? [info.name] : [])),

        ips: cleanArray(Array.isArray(info.ip) ? info.ip : (info.ip ? [info.ip] : [])).filter(item => !isExemptIp(item)),
        clientIds: cleanArray(Array.isArray(info.clientId) ? info.clientId : (info.clientId ? [info.clientId] : [])),
        reason: reason || tr(null, "ban.reason.default"),
        expireTime: expire
    };

    bans.push(newBan);
    bans = mergeBans(bans);
    banDb.set("list", bans);
    whInvalidateCache("bans");
}

function checkCloudBan(xuid, name, ip, clientId, callback) {
    let cfg = config.get("ban");
    let checked = 0;
    let total = (cfg.cloudBlackBE ? 1 : 0) + (cfg.cloudUniteBan ? 1 : 0);
    if (total === 0) {
        callback(false, "");
        return;
    }

    let isBanned = false;
    let finalReason = "";

    function finish() {
        checked++;
        if (isBanned && checked <= total) {
            checked = 999;
            callback(true, finalReason);
        } else if (checked === total && !isBanned) {
            callback(false, "");
        }
    }

    if (cfg.cloudBlackBE) {
        logger.info(`开始进行 ${name} BlackBE云端黑名单检查`);
        let url = `https://api.blackbe.work/openapi/v3/check/?xuid=${xuid || ""}&name=${name || ""}`;
        network.httpGet(url, (status, result) => {
            if (status === 200 && result) {
                try {
                    let res = JSON.parse(result);
                    if (res.success && res.data && res.data.exist) {
                        isBanned = true;
                        finalReason = "BlackBE: " + (res.data.info[0].info || res.message);
                        logger.info(`${name} BlackBE云端黑名单检查不通过`);
                        csvLog("BanCheck", "System", `${name} failed BlackBE cloud ban check`);
                    } else {
                        logger.info(`${name} BlackBE云端黑名单检查通过`);
                        csvLog("BanCheck", "System", `${name} passed BlackBE cloud ban check`);
                    }
                } catch (e) {
                    logger.info(`${name} BlackBE云端黑名单检查接口异常`);
                    csvLog("BanCheck", "System", `${name} BlackBE API parse error`);
                }
            } else {
                logger.info(`${name} BlackBE云端黑名单检查接口异常`);
                csvLog("BanCheck", "System", `${name} BlackBE API error (Status: ${status})`);
            }
            finish();
        });
    }

    if (cfg.cloudUniteBan) {
        logger.info(`开始进行 ${name} UniteBan云端黑名单检查`);
        let url = `https://uniteban.megastudio.cn/api/check_ban.php?xuid=${xuid || ""}`;
        if (ip) url += `&ip_address=${ip}`;
        if (clientId) url += `&client_id=${clientId}`;
        network.httpGet(url, (status, result) => {
            if (status === 200 && result) {
                try {
                    let res = JSON.parse(result);
                    if (res.ok && res.data && res.data.banned) {
                        isBanned = true;
                        finalReason = "UniteBan: " + res.data.ban.reason;
                        logger.info(`${name} UniteBan云端黑名单检查不通过`);
                        csvLog("BanCheck", "System", `${name} failed UniteBan cloud ban check`);
                    } else {
                        logger.info(`${name} UniteBan云端黑名单检查通过`);
                        csvLog("BanCheck", "System", `${name} passed UniteBan cloud ban check`);
                    }
                } catch (e) {
                    logger.info(`${name} UniteBan云端黑名单检查接口异常`);
                    csvLog("BanCheck", "System", `${name} UniteBan API parse error`);
                }
            } else {
                logger.info(`${name} UniteBan云端黑名单检查接口异常`);
                csvLog("BanCheck", "System", `${name} UniteBan API error (Status: ${status})`);
            }
            finish();
        });
    }
}

function sendBanForm(admin) {
    let onlinePlayers = mc.getOnlinePlayers().filter(p => !p.isSimulatedPlayer());

    let pList = onlinePlayers.map(p => ({ xuid: p.xuid, name: p.realName }));
    let names = pList.map(p => p.name);

    let fm = mc.newCustomForm().setTitle(tr(admin, "ban.form.title"));
    fm.addDropdown(tr(admin, "ban.form.dropdown"), [tr(admin, "ban.form.dropdown.empty"), ...names], 0);
    fm.addInput(tr(admin, "ban.form.input_name"), tr(admin, "ban.form.name_ph"), "");
    fm.addInput(tr(admin, "ban.form.input_days"), tr(admin, "ban.form.days_ph"), "");
    fm.addInput(tr(admin, "ban.form.input_reason"), tr(admin, "ban.form.reason_ph"), tr(admin, "ban.reason.default"));

    admin.sendForm(fm, (pl, data) => {
        if (!data) return;
        let targetStr = "";
        let targetPlayer = null;

        if (data[1] && data[1].trim() !== "") {
            targetStr = data[1].trim();
        } else if (data[0] > 0) {

            let tXuid = pList[data[0] - 1].xuid;
            targetPlayer = mc.getPlayer(tXuid);
            targetStr = pList[data[0] - 1].name;
        } else {
            sendMsg(pl, "ban.err.no_target");
            return;
        }

        let days = parseFloat(data[2]);
        if (isNaN(days) || days <= 0) days = null;
        let reason = data[3] || tr(pl, "ban.reason.default");

        processBan(pl, targetStr, targetPlayer, days, reason);
    });
}

function processBan(admin, targetStr, targetPlayer, days, reason) {
    let info = { xuid: [], name: [], ip: [], clientId: [] };

    if (!targetPlayer) {
        let tp = mc.getPlayer(targetStr);
        if (tp) targetPlayer = tp;
    }

    if (targetPlayer) {
        info.xuid.push(targetPlayer.xuid);
        info.name.push(targetPlayer.realName);
        let dv = targetPlayer.getDevice();
        let pip = getPureIp(dv ? dv.ip : targetPlayer.ip);

        if (pip && !isExemptIp(pip)) info.ip.push(pip);
        if (dv && dv.clientId) info.clientId.push(dv.clientId);
    } else {
        if (/^\d{16}$/.test(targetStr)) info.xuid.push(targetStr);
        else info.name.push(targetStr);
    }

    if (config.get("playerDatabase") && config.get("playerDatabase").enabled) {
        let pData = null;
        let pXuid = info.xuid.length > 0 ? info.xuid[0] : null;

        if (pXuid) {
            pData = pdbGet(pXuid);
        } else if (info.name.length > 0) {
            let entry = PdbIndex.findExactName(info.name[0]);
            if (entry) {
                pData = pdbGet(entry.xuid);
                info.xuid.push(entry.xuid);
            }
        }

        if (pData) {
            if (pData.name && !info.name.includes(pData.name)) info.name.push(pData.name);
            if (pData.historyname) pData.historyname.forEach(n => { if (!info.name.includes(n)) info.name.push(n); });

            if (pData.IPs) pData.IPs.forEach(ip => {
                if (!isExemptIp(ip) && !info.ip.includes(ip)) info.ip.push(ip);
            });

            if (pData.clientIDs) pData.clientIDs.forEach(cid => { if (!info.clientId.includes(cid)) info.clientId.push(cid); });
        }
    }

    addLocalBan(info, reason, days);
    appendBanHistory(info.xuid, "BAN", admin.realName || "Console", days, reason);

    let targetP = targetPlayer || (info.xuid.length > 0 ? mc.getPlayer(info.xuid[0]) : null) || (info.name.length > 0 ? mc.getPlayer(info.name[0]) : null);
    if (targetP) targetP.kick(tr(targetP, "ban.kick.local", { reason: reason }));

    sendMsg(admin.tell ? admin : null, "ban.success");
    let tNameOrXuid = info.name.length > 0 ? info.name[0] : (info.xuid.length > 0 ? info.xuid[0] : "Unknown");
    csvLog("Ban", admin.realName || "Console", `Banned ${tNameOrXuid} for ${days ? days + " days" : "forever"}`);
}

function unbanById(banId, operator) {
    let bans = banDb.get("list") || [];
    for (let i = 0; i < bans.length; i++) {
        if (bans[i].id !== banId) continue;
        let targetBan = bans[i];
        bans.splice(i, 1);
        banDb.set("list", bans);
        whInvalidateCache("bans");
        let namesStr = targetBan.names.length > 0 ? targetBan.names.join(", ") : targetBan.xuids.join(", ");
        appendBanHistory(targetBan.xuids, "UNBAN", operator || "Console", null, targetBan.reason);
        csvLog("Unban", operator || "Console", `Unbanned ${namesStr}`);
        return { ok: true, namesStr: namesStr };
    }
    return { ok: false };
}

function sendBanDetailForm(admin, banId, onBack) {
    let bans = banDb.get("list") || [];
    let b = bans.find(item => item.id === banId);
    if (!b) {
        sendMsg(admin, "unban.not_found");
        if (onBack) onBack(admin);
        return;
    }
    let none = tr(admin, "general.none");
    let infoStr = tr(admin, "ban.detail.info", {
        names: (b.names && b.names.length) ? b.names.join(", ") : none,
        xuids: (b.xuids && b.xuids.length) ? b.xuids.join(", ") : none,
        ips: (b.ips && b.ips.length) ? b.ips.join(", ") : none,
        cids: (b.clientIds && b.clientIds.length) ? b.clientIds.join(", ") : none,
        reason: b.reason || none,
        expire: b.expireTime ? fmtTime(b.expireTime) : tr(admin, "general.permanent")
    });
    let fm = mc.newSimpleForm().setTitle(tr(admin, "ban.detail.title")).setContent(infoStr)
        .addButton(tr(admin, "ban.detail.btn.unban"));
    if (onBack) fm.addButton(tr(admin, "general.back"));

    admin.sendForm(fm, (pl, id) => {
        if (id === 0) {
            let res = unbanById(banId, pl.realName);
            if (res.ok) sendMsg(pl, "unban.success", { name: res.namesStr });
            else sendMsg(pl, "unban.not_found");
            if (onBack) onBack(pl);
        } else if (id === 1 && onBack) {
            onBack(pl);
        }
    });
}

function sendUnbanForm(admin, onBack, filterKw) {
    let allBans = banDb.get("list") || [];
    let now = Date.now();
    let activeBans = allBans.filter(b => !b.expireTime || b.expireTime >= now);
    let kw = String(filterKw || "").trim().toLowerCase();
    let filtered = kw ? activeBans.filter(b => {
        return (b.names || []).some(n => n.toLowerCase().includes(kw))
            || (b.xuids || []).some(x => x.toLowerCase().includes(kw))
            || String(b.reason || "").toLowerCase().includes(kw);
    }) : activeBans;

    if (filtered.length === 0 && !kw && !onBack) {
        sendMsg(admin, "unban.none");
        return;
    }

    let headerButtons = [
        {
            text: tr(admin, "unban.filter.btn", { kw: filterKw || tr(admin, "general.none") }),
            onClick: (pl) => {
                let cfm = mc.newCustomForm().setTitle(tr(pl, "unban.filter.title"))
                    .addInput(tr(pl, "unban.filter.input"), "", filterKw || "");
                pl.sendForm(cfm, (pl2, data) => {
                    if (data == null) sendUnbanForm(pl2, onBack, filterKw);
                    else sendUnbanForm(pl2, onBack, (data[0] || "").trim());
                });
            }
        },
        {
            text: tr(admin, "unban.exempt_entry"),
            onClick: (pl) => sendExemptIpMenu(pl, (pl2) => sendUnbanForm(pl2, onBack, filterKw))
        }
    ];

    sendPagedSimpleForm(admin, {
        title: tr(admin, "unban.form.title"),
        content: filtered.length === 0 ? tr(admin, "unban.none") : "",
        items: filtered.slice().reverse(),
        pageSize: 12,
        headerButtons: headerButtons,
        renderItem: (b, _i, pl) => {
            let title = (b.names.length > 0 ? b.names.join(", ") : b.xuids.join(", "));
            let exp = b.expireTime ? fmtTime(b.expireTime) : tr(pl, "general.permanent");
            return `${title}\n${exp} | ${(b.reason || "").slice(0, 24)}`;
        },
        onSelect: (pl, b) => sendBanDetailForm(pl, b.id, (pl2) => sendUnbanForm(pl2, onBack, filterKw)),
        onBack: onBack || null
    });
}

function sendExemptIpAddForm(admin, onBack) {
    let fm = mc.newCustomForm().setTitle(tr(admin, "ban.exempt.add.title"))
        .addInput(tr(admin, "ban.exempt.add.input"), tr(admin, "ban.exempt.add.ph"), "");
    admin.sendForm(fm, (pl, data) => {
        if (data == null) {
            sendExemptIpMenu(pl, onBack);
            return;
        }
        let rule = (data[0] || "").trim();
        let res = addExemptIp(rule, pl.realName);
        if (res.ok) pl.tell(PREFIX + tr(pl, "ban.exempt.add.ok", { rule: res.rule }));
        else if (res.reason === "duplicate") pl.tell(PREFIX + tr(pl, "ban.exempt.err.dup"));
        else pl.tell(PREFIX + tr(pl, "ban.exempt.err.invalid"));
        sendExemptIpMenu(pl, onBack);
    });
}

function sendExemptIpMenu(admin, onBack) {
    let list = getExemptIps();
    sendPagedSimpleForm(admin, {
        title: tr(admin, "ban.exempt.title"),
        content: tr(admin, "ban.exempt.desc", { count: list.length }),
        items: list,
        pageSize: 12,
        headerButtons: [
            { text: tr(admin, "ban.exempt.btn.add"), onClick: (pl) => sendExemptIpAddForm(pl, onBack) }
        ],
        renderItem: (rule) => rule,
        onSelect: (pl, rule) => {
            sendConfirmForm(
                pl,
                tr(pl, "ban.exempt.del.confirm_title"),
                tr(pl, "ban.exempt.del.confirm_desc", { rule: rule }),
                (pl2) => {
                    let res = removeExemptIp(rule, pl2.realName);
                    if (res.ok) pl2.tell(PREFIX + tr(pl2, "ban.exempt.del.ok", { rule: rule }));
                    else pl2.tell(PREFIX + tr(pl2, "ban.exempt.err.not_found"));
                    sendExemptIpMenu(pl2, onBack);
                },
                (pl2) => sendExemptIpMenu(pl2, onBack)
            );
        },
        onBack: onBack || null
    });
}

function processUnbanStr(admin, targetStr) {
    let bans = banDb.get("list") || [];
    let found = -1;
    for (let i = 0; i < bans.length; i++) {
        if (bans[i].xuids.includes(targetStr) || bans[i].names.includes(targetStr)) {
            found = i; break;
        }
    }
    if (found !== -1) {
        let targetBan = bans[found];
        bans.splice(found, 1);
        banDb.set("list", bans);
        whInvalidateCache("bans");
        appendBanHistory(targetBan.xuids, "UNBAN", admin.realName || "Console", null, targetBan.reason);
        sendMsg(admin.tell ? admin : null, "unban.success", { name: targetStr });
        csvLog("Unban", admin.realName || "Console", `Unbanned ${targetStr}`);
    } else {
        sendMsg(admin.tell ? admin : null, "unban.not_found");
    }
}

function registerBanCommands() {
    let cmdBan = mc.newCommand("ban", "封禁玩家", PermType.GameMasters);
    cmdBan.optional("target", ParamType.String);
    cmdBan.optional("days", ParamType.Float);
    cmdBan.optional("reason", ParamType.RawText);
    cmdBan.overload([]);
    cmdBan.overload(["target"]);
    cmdBan.overload(["target", "days"]);
    cmdBan.overload(["target", "days", "reason"]);
    cmdBan.setCallback((cmd, origin, out, results) => {
        let days = (results.days !== undefined && results.days > 0) ? results.days : null;
        let reason = results.reason ? String(results.reason).trim() : "";
        if (!origin.player) {
            if (results.target) processBan({ realName: "Console" }, results.target, null, days, reason || tr(null, "ban.reason.default"));
            else out.error(tr(null, "unban.console_err"));
            return;
        }
        if (results.target) {
            processBan(origin.player, results.target, null, days, reason || tr(origin.player, "ban.reason.default"));
        } else {
            sendBanForm(origin.player);
        }
    });
    cmdBan.setup();

    let cmdUnban = mc.newCommand("unban", "解除封禁", PermType.GameMasters);
    cmdUnban.optional("target", ParamType.String);
    cmdUnban.overload(["target"]);
    cmdUnban.overload([]);
    cmdUnban.setCallback((cmd, origin, out, results) => {
        if (!origin.player) {
            if (results.target) processUnbanStr({ realName: "Console" }, results.target);
            else out.error(tr(null, "unban.console_err"));
            return;
        }
        if (results.target) {
            processUnbanStr(origin.player, results.target);
        } else {
            sendUnbanForm(origin.player);
        }
    });
    cmdUnban.setup();

    let cmdExempt = mc.newCommand("banexempt", "管理排除 IP (封禁豁免)", PermType.GameMasters);
    cmdExempt.setEnum("UE_BanExemptAction", ["list", "add", "remove"]);
    cmdExempt.optional("action", ParamType.Enum, "UE_BanExemptAction", "UE_BanExemptAction", 1);
    cmdExempt.optional("rule", ParamType.String);
    cmdExempt.overload([]);
    cmdExempt.overload(["action"]);
    cmdExempt.overload(["action", "rule"]);
    cmdExempt.setCallback((cmd, origin, out, results) => {
        let action = results.action;
        let op = origin.player ? origin.player.realName : "Console";
        if (!action) {
            if (origin.player) {
                sendExemptIpMenu(origin.player);
                return;
            }
            action = "list";
        }
        if (action === "list") {
            let list = getExemptIps();
            let msg = tr(origin.player, "ban.exempt.list.msg", {
                count: list.length,
                list: list.length ? list.join(", ") : tr(origin.player, "general.none")
            });
            if (origin.player) origin.player.tell(PREFIX + msg);
            else out.success(msg);
        } else if (action === "add") {
            if (!results.rule) {
                let err = tr(origin.player, "ban.exempt.usage.add");
                if (origin.player) origin.player.tell(PREFIX + err);
                else out.error(err);
                return;
            }
            let res = addExemptIp(results.rule, op);
            let msg = res.ok
                ? tr(origin.player, "ban.exempt.add.ok", { rule: res.rule })
                : tr(origin.player, res.reason === "duplicate" ? "ban.exempt.err.dup" : "ban.exempt.err.invalid");
            if (origin.player) origin.player.tell(PREFIX + msg);
            else (res.ok ? out.success(msg.replace(/§[0-9a-fk-or]/g, "")) : out.error(msg.replace(/§[0-9a-fk-or]/g, "")));
        } else if (action === "remove") {
            if (!results.rule) {
                let err = tr(origin.player, "ban.exempt.usage.remove");
                if (origin.player) origin.player.tell(PREFIX + err);
                else out.error(err);
                return;
            }
            let res = removeExemptIp(results.rule, op);
            let msg = res.ok
                ? tr(origin.player, "ban.exempt.del.ok", { rule: res.rule })
                : tr(origin.player, "ban.exempt.err.not_found");
            if (origin.player) origin.player.tell(PREFIX + msg);
            else (res.ok ? out.success(msg.replace(/§[0-9a-fk-or]/g, "")) : out.error(msg.replace(/§[0-9a-fk-or]/g, "")));
        }
    });
    cmdExempt.setup();
}

function getPubHomes() {
    let content = pubHomeDb.read();
    return content ? JSON.parse(content) : {};
}
function savePubHomes(obj) {
    pubHomeDb.write(JSON.stringify(obj, null, 4));
}

function registerHomeCommands() {
    let cmdHome = mc.newCommand("home", "家园系统 / Home System", PermType.Any);
    cmdHome.setEnum("UE_HomeAction", ["add", "delete", "go", "publish"]);
    cmdHome.optional("action", ParamType.Enum, "UE_HomeAction", "UE_HomeAction", 1);
    cmdHome.optional("name", ParamType.String);
    cmdHome.overload([]);
    cmdHome.overload(["action"]);
    cmdHome.overload(["action", "name"]);

    cmdHome.setCallback((cmd, origin, out, results) => {
        if (!origin.player || origin.player.isSimulatedPlayer()) return;
        let pl = origin.player;

        let action = results.action;
        let name = results.name;

        if (!action) {
            sendHomeMainForm(pl);
            return;
        }

        switch (action) {
            case "add":
                if (name) processHomeAdd(pl, name);
                else sendHomeAddForm(pl);
                break;
            case "delete":
                if (name) processHomeDelete(pl, name);
                else sendHomeDeleteForm(pl);
                break;
            case "go":
                if (name) processHomeGo(pl, name);
                else sendHomeGoForm(pl);
                break;
            case "publish":
                sendHomePublishMainForm(pl);
                break;
        }
    });
    cmdHome.setup();

    let cmdHomeWarp = mc.newCommand("homewarp", "前往公开家园 / Public Homes", PermType.Any);
    cmdHomeWarp.overload([]);
    cmdHomeWarp.setCallback((cmd, origin) => {
        if (origin.player && !origin.player.isSimulatedPlayer()) sendPubHomeListForm(origin.player);
    });
    cmdHomeWarp.setup();

    let cmdHomeWarpAdmin = mc.newCommand("homewarpadmin", "管理公开家园 / Admin Public Homes", PermType.GameMasters);
    cmdHomeWarpAdmin.overload([]);
    cmdHomeWarpAdmin.setCallback((cmd, origin) => {
        if (origin.player && !origin.player.isSimulatedPlayer()) sendPubHomeAdminForm(origin.player);
    });
    cmdHomeWarpAdmin.setup();
}

function processHomeAdd(pl, name) {
    if (!name || name.trim() === "") return;
    let homes = homeDb.get(pl.xuid) || {};
    if (homes[name]) { sendMsg(pl, "home.add.exist", { name: name }); return; }

    let currentCount = Object.keys(homes).length;
    let cost = Math.floor(Formulas.homeAddCost(currentCount));
    if (isNaN(cost) || cost < 0) cost = 0;

    if (Eco.get(pl) < cost) { sendMsg(pl, "home.add.nomoney", { cost: cost }); return; }
    if (!Eco.reduce(pl, cost)) { sendMsg(pl, "error.deduct"); return; }

    let pos = pl.pos;
    homes[name] = { x: pos.x, y: pos.y, z: pos.z, dimid: pos.dimid };
    homeDb.set(pl.xuid, homes);
    sendMsg(pl, "home.add.success", { name: name, cost: cost });
    csvLog("Home", pl.realName, "Added home " + name);
}

function processHomeDelete(pl, name) {
    let homes = homeDb.get(pl.xuid) || {};
    if (!homes[name]) { sendMsg(pl, "home.not_found", { name: name }); return; }

    delete homes[name];
    homeDb.set(pl.xuid, homes);

    let pubId = pl.xuid + "_" + name;
    let pubHomes = getPubHomes();
    if (pubHomes[pubId]) {
        delete pubHomes[pubId];
        savePubHomes(pubHomes);
    }
    sendMsg(pl, "home.delete.success", { name: name });
    csvLog("Home", pl.realName, "Deleted home " + name);
}

function processHomeGo(pl, name) {
    let homes = homeDb.get(pl.xuid) || {};
    if (!homes[name]) { sendMsg(pl, "home.not_found", { name: name }); return; }

    let count = Util.getCount("homeGoCounts", pl.xuid);
    let cost = Math.floor(Formulas.homeGoCost(count));
    if (isNaN(cost) || cost < 0) cost = 0;

    if (Eco.get(pl) < cost) { sendMsg(pl, "home.go.nomoney", { cost: cost }); return; }
    if (!Eco.reduce(pl, cost)) { sendMsg(pl, "error.deduct"); return; }

    Util.addCount("homeGoCounts", pl.xuid);
    let h = homes[name];
    pl.teleport(h.x, h.y, h.z, h.dimid);
    sendMsg(pl, "home.go.success", { name: name, cost: cost });
    csvLog("Home", pl.realName, "Went to home " + name);
}

function sendHomeMainForm(pl) {
    let fm = mc.newSimpleForm()
        .setTitle(tr(pl, "home.main.title"))
        .setContent(tr(pl, "home.main.desc"))
        .addButton(tr(pl, "home.main.btn.go"))
        .addButton(tr(pl, "home.main.btn.add"))
        .addButton(tr(pl, "home.main.btn.delete"))
        .addButton(tr(pl, "home.main.btn.publish"));

    pl.sendForm(fm, (player, id) => {
        if (id == null) return;
        if (id === 0) sendHomeGoForm(player);
        if (id === 1) sendHomeAddForm(player);
        if (id === 2) sendHomeDeleteForm(player);
        if (id === 3) sendHomePublishMainForm(player);
    });
}

function sendHomeAddForm(pl) {
    let fm = mc.newCustomForm().setTitle(tr(pl, "home.add.title"));
    fm.addInput(tr(pl, "home.add.name"), tr(pl, "home.add.name_ph"));
    pl.sendForm(fm, (player, data) => { if (data != null && (data[0] || "").trim() !== "") processHomeAdd(player, data[0]); });
}

function sendHomeDeleteForm(pl) {
    let homes = homeDb.get(pl.xuid) || {};
    let names = Object.keys(homes);
    if (names.length === 0) { sendMsg(pl, "home.none"); return; }

    sendPagedSimpleForm(pl, {
        title: tr(pl, "home.delete.title"),
        content: tr(pl, "home.delete.desc"),
        items: names,
        pageSize: 15,
        renderItem: (n, _i, curPl) => {
            let h = homes[n];
            return tr(curPl, "home.go.btn", {
                name: n,
                dim: getDimName(curPl, h.dimid),
                x: Math.floor(h.x),
                y: Math.floor(h.y),
                z: Math.floor(h.z)
            });
        },
        onSelect: (player, name) => {
            sendConfirmForm(
                player,
                tr(player, "home.delete.confirm_title"),
                tr(player, "home.delete.confirm_desc", { name: name }),
                (pl2) => processHomeDelete(pl2, name),
                (pl2) => sendHomeDeleteForm(pl2)
            );
        },
        onBack: (player) => sendHomeMainForm(player)
    });
}

function sendHomeGoForm(pl) {
    let homes = homeDb.get(pl.xuid) || {};
    let names = Object.keys(homes);
    if (names.length === 0) { sendMsg(pl, "home.none"); return; }

    let cost = Math.floor(Formulas.homeGoCost(Util.getCount("homeGoCounts", pl.xuid)));
    if (isNaN(cost) || cost < 0) cost = 0;

    sendPagedSimpleForm(pl, {
        title: tr(pl, "home.go.title"),
        content: tr(pl, "home.go.desc", { cost: cost }),
        items: names,
        pageSize: 15,
        renderItem: (n, _i, curPl) => {
            let h = homes[n];
            return tr(curPl, "home.go.btn", {
                name: n,
                dim: getDimName(curPl, h.dimid),
                x: Math.floor(h.x),
                y: Math.floor(h.y),
                z: Math.floor(h.z)
            });
        },
        onSelect: (player, name) => processHomeGo(player, name),
        onBack: (player) => sendHomeMainForm(player)
    });
}

function sendHomePublishMainForm(pl) {
    let fm = mc.newSimpleForm()
        .setTitle(tr(pl, "home.pub.title"))
        .addButton(tr(pl, "home.pub.btn.create"))
        .addButton(tr(pl, "home.pub.btn.remove"));
    pl.sendForm(fm, (player, id) => {
        if (id === 0) sendHomePublishCreateForm(player);
        if (id === 1) sendHomePublishRemoveForm(player);
    });
}

function sendHomePublishCreateForm(pl) {
    let cfg = config.get("home").publish;
    if (!cfg.enabled) { sendMsg(pl, "home.pub.disabled"); return; }

    let pubHomes = getPubHomes();
    let globalCount = Object.keys(pubHomes).length;
    if (globalCount >= cfg.maxGlobal) { sendMsg(pl, "home.pub.full_global"); return; }

    let playerPubCount = 0;
    for (let k in pubHomes) { if (pubHomes[k].publisherXuid === pl.xuid) playerPubCount++; }
    if (playerPubCount >= cfg.maxPerPlayer) { sendMsg(pl, "home.pub.full_player"); return; }

    let homes = homeDb.get(pl.xuid) || {};
    let availableHomes = [];
    for (let name of Object.keys(homes)) {
        if (!pubHomes[pl.xuid + "_" + name]) availableHomes.push(name);
    }
    if (availableHomes.length === 0) { sendMsg(pl, "home.pub.no_available"); return; }

    let fm = mc.newCustomForm()
        .setTitle(tr(pl, "home.pub.create.title"))
        .addLabel(tr(pl, "home.pub.create.desc", { max: cfg.maxDays }))
        .addDropdown(tr(pl, "home.pub.create.select"), availableHomes, 0)
        .addInput(tr(pl, "home.pub.create.days"), "1 - " + cfg.maxDays, "7");

    pl.sendForm(fm, (player, data) => {
        if (data == null) return;
        let selectedHome = availableHomes[data[1]];
        let days = parseInt(data[2]);
        if (isNaN(days) || days < 1 || days > cfg.maxDays) { sendMsg(player, "home.pub.invalid_days"); return; }
        if (!checkWordFilter(selectedHome)) { sendMsg(player, "wordfilter.blocked"); return; }

        let cost = Math.floor(Formulas.homePublishCost(days));
        if (isNaN(cost) || cost < 0) cost = 0;

        let pPubs = getPubHomes();
        if (Object.keys(pPubs).length >= cfg.maxGlobal || pPubs[pl.xuid + "_" + selectedHome]) {
            sendMsg(player, "home.pub.failed"); return;
        }

        if (Eco.get(player) < cost) { sendMsg(player, "home.pub.nomoney", { cost: cost }); return; }
        if (!Eco.reduce(player, cost)) { sendMsg(player, "error.deduct"); return; }

        let hData = homes[selectedHome];
        pPubs[pl.xuid + "_" + selectedHome] = {
            name: selectedHome, publisherName: player.realName, publisherXuid: player.xuid,
            x: hData.x, y: hData.y, z: hData.z, dimid: hData.dimid,
            expireTime: Date.now() + days * 86400000
        };
        savePubHomes(pPubs);
        sendMsg(player, "home.pub.success", { name: selectedHome, days: days, cost: cost });
        csvLog("Home", player.realName, "Published home " + selectedHome);
    });
}

function sendHomePublishRemoveForm(pl) {
    let pubHomes = getPubHomes();
    let myPubs = [];
    for (let k in pubHomes) { if (pubHomes[k].publisherXuid === pl.xuid) myPubs.push(pubHomes[k]); }

    if (myPubs.length === 0) { sendMsg(pl, "home.pub.remove.none"); return; }

    sendPagedSimpleForm(pl, {
        title: tr(pl, "home.pub.remove.title"),
        content: tr(pl, "home.pub.remove.desc"),
        items: myPubs,
        pageSize: 15,
        renderItem: (p, _i, curPl) => {
            let remainingDays = Math.max(0, (p.expireTime - Date.now()) / 86400000).toFixed(1);
            return tr(curPl, "home.pub.remove.btn", { name: p.name, days: remainingDays });
        },
        onSelect: (player, selected) => {
            sendConfirmForm(
                player,
                tr(player, "home.pub.remove.confirm_title"),
                tr(player, "home.pub.remove.confirm_desc", { name: selected.name }),
                (pl2) => {
                    let pData = getPubHomes();
                    let pubId = selected.publisherXuid + "_" + selected.name;
                    if (pData[pubId]) {
                        delete pData[pubId];
                        savePubHomes(pData);
                        sendMsg(pl2, "home.pub.remove.success", { name: selected.name });
                        csvLog("Home", pl2.realName, "Removed public home " + selected.name);
                    }
                },
                (pl2) => sendHomePublishRemoveForm(pl2)
            );
        },
        onBack: (player) => sendHomePublishMainForm(player)
    });
}

function sendPubHomeListForm(pl) {
    let pubHomes = getPubHomes();
    let keys = Object.keys(pubHomes);
    if (keys.length === 0) { sendMsg(pl, "home.pub.list.none"); return; }

    let now = Date.now();
    let list = keys.map(k => pubHomes[k]);
    let cost = Math.floor(Formulas.homeGoCost(Util.getCount("homeGoCounts", pl.xuid)));
    if (isNaN(cost) || cost < 0) cost = 0;

    sendPagedSimpleForm(pl, {
        title: tr(pl, "home.pub.list.title"),
        content: tr(pl, "home.pub.list.desc_v2", { count: list.length, cost: cost }),
        items: list,
        pageSize: 15,
        renderItem: (p, _i, curPl) => {
            let days = p.expireTime ? Math.max(0, Math.ceil((p.expireTime - now) / 86400000)) : "-";
            return tr(curPl, "home.pub.list.btn", {
                publisher: p.publisherName,
                name: p.name,
                dim: getDimName(curPl, p.dimid),
                x: Math.floor(p.x),
                y: Math.floor(p.y),
                z: Math.floor(p.z),
                days: days
            });
        },
        onSelect: (player, selected) => {
            let count = Util.getCount("homeGoCounts", player.xuid);
            let curCost = Math.floor(Formulas.homeGoCost(count));
            if (isNaN(curCost) || curCost < 0) curCost = 0;

            if (Eco.get(player) < curCost) { sendMsg(player, "home.go.nomoney", { cost: curCost }); return; }
            if (!Eco.reduce(player, curCost)) { sendMsg(player, "error.deduct"); return; }

            Util.addCount("homeGoCounts", player.xuid);
            player.teleport(selected.x, selected.y, selected.z, selected.dimid);
            sendMsg(player, "home.go.success", { name: selected.name, cost: curCost });
            csvLog("Home", player.realName, "Went to public home " + selected.name);
        }
    });
}

function sendPubHomeAdminForm(pl) {
    let pubHomes = getPubHomes();
    let keys = Object.keys(pubHomes);
    if (keys.length === 0) { sendMsg(pl, "home.pub.list.none"); return; }

    let list = keys.map(k => ({ id: k, data: pubHomes[k] }));
    sendPagedSimpleForm(pl, {
        title: tr(pl, "home.pub.admin.title"),
        content: tr(pl, "home.pub.admin.desc"),
        items: list,
        pageSize: 15,
        renderItem: (p, _i, curPl) => `[${p.data.publisherName}] ${p.data.name}\n[${getDimName(curPl, p.data.dimid)}] ${Math.floor(p.data.x)}, ${Math.floor(p.data.y)}, ${Math.floor(p.data.z)}`,
        onSelect: (player, selected) => {
            sendConfirmForm(
                player,
                tr(player, "home.pub.admin.confirm_title"),
                tr(player, "home.pub.admin.confirm_desc", { publisher: selected.data.publisherName, name: selected.data.name }),
                (pl2) => {
                    let pData = getPubHomes();
                    if (pData[selected.id]) {
                        delete pData[selected.id];
                        savePubHomes(pData);
                        sendMsg(pl2, "home.pub.admin.removed", { name: selected.data.name });
                        csvLog("Admin", pl2.realName, "Force removed public home " + selected.data.name);
                    }
                    sendPubHomeAdminForm(pl2);
                },
                (pl2) => sendPubHomeAdminForm(pl2)
            );
        }
    });
}

function registerSuicideCommands() {
    let cmdSuicide = mc.newCommand("suicide", "自杀 / Suicide", PermType.Any);
    cmdSuicide.overload([]);
    cmdSuicide.setCallback((cmd, origin) => {
        if (!origin.player || origin.player.isSimulatedPlayer()) return;
        let pl = origin.player;
        let cost = Math.floor(Formulas.suicideCost(Util.getCount("suicideCounts", pl.xuid)));
        if (isNaN(cost) || cost < 0) cost = 0;

        if (Eco.get(pl) < cost) { sendMsg(pl, "suicide.nomoney", { cost: cost }); return; }
        if (!Eco.reduce(pl, cost)) { sendMsg(pl, "error.deduct"); return; }

        Util.addCount("suicideCounts", pl.xuid);
        pl.kill();
        sendMsg(pl, "suicide.success", { cost: cost });
        csvLog("Suicide", pl.realName, "Committed suicide");
    });
    cmdSuicide.setup();
}

function registerBackCommands() {
    let cmdBack = mc.newCommand("back", "返回死亡点 / Back to death point", PermType.Any);
    cmdBack.setEnum("UE_GuiEnum", ["gui"]);
    cmdBack.optional("action", ParamType.Enum, "UE_GuiEnum", "UE_GuiEnum", 1);
    cmdBack.overload([]);
    cmdBack.overload(["action"]);
    cmdBack.setCallback((cmd, origin, out, results) => {
        if (!origin.player || origin.player.isSimulatedPlayer()) return;
        let pl = origin.player;
        let records = deathDb.get(pl.xuid) || [];
        if (records.length === 0) { sendMsg(pl, "back.none"); return; }

        if (results.action === "gui") sendBackForm(pl, records);
        else processBack(pl, records, 0);
    });
    cmdBack.setup();
}

function sendBackForm(pl, records) {
    let fm = mc.newSimpleForm().setTitle(tr(pl, "back.title"));
    let count = Util.getCount("backCounts", pl.xuid);
    records.forEach((r, idx) => {
        let cost = Math.floor(Formulas.backCost(count, idx + 1));
        if (isNaN(cost) || cost < 0) cost = 0;
        fm.addButton(tr(pl, "back.btn", {
            time: r.time, dim: getDimName(pl, r.dimid),
            x: Math.floor(r.x), y: Math.floor(r.y), z: Math.floor(r.z), cost: cost
        }));
    });
    pl.sendForm(fm, (player, id) => { if (id != null) processBack(player, records, id); });
}

function processBack(pl, records, recordIndex) {
    if (recordIndex < 0 || recordIndex >= records.length) return;
    let cost = Math.floor(Formulas.backCost(Util.getCount("backCounts", pl.xuid), recordIndex + 1));
    if (isNaN(cost) || cost < 0) cost = 0;

    if (Eco.get(pl) < cost) { sendMsg(pl, "back.nomoney", { cost: cost }); return; }
    if (!Eco.reduce(pl, cost)) { sendMsg(pl, "error.deduct"); return; }

    Util.addCount("backCounts", pl.xuid);
    let r = records[recordIndex];
    pl.teleport(r.x, r.y, r.z, r.dimid);
    sendMsg(pl, "back.success", { cost: cost });
    csvLog("Back", pl.realName, "Went back to death point");
}

function registerWarpCommands() {
    let cmdWarpSet = mc.newCommand("warpset", "管理地标 / Manage Warps", PermType.GameMasters);
    cmdWarpSet.overload([]);
    cmdWarpSet.setCallback((cmd, origin) => {
        if (origin.player && !origin.player.isSimulatedPlayer()) sendWarpSetMenu(origin.player);
    });
    cmdWarpSet.setup();

    let cmdWarp = mc.newCommand("warp", "地标传送 / Warp Teleport", PermType.Any);
    cmdWarp.setEnum("UE_WarpAction", ["go"]);
    cmdWarp.optional("action", ParamType.Enum, "UE_WarpAction", "UE_WarpAction", 1);
    cmdWarp.optional("name", ParamType.String);
    cmdWarp.overload([]);
    cmdWarp.overload(["action"]);
    cmdWarp.overload(["action", "name"]);
    cmdWarp.setCallback((cmd, origin, out, results) => {
        if (origin.player && !origin.player.isSimulatedPlayer()) {
            if (results.action === "go" && results.name) {
                processWarpGo(origin.player, results.name);
            } else {
                sendWarpForm(origin.player);
            }
        }
    });
    cmdWarp.setup();
}

function getWarpsObj() { let content = warpDb.read(); return content ? JSON.parse(content) : {}; }

function processWarpGo(player, name) {
    let warps = getWarpsObj();
    if (!warps[name]) { sendMsg(player, "warp.not_found", { name: name }); return; }

    let w = warps[name];
    let cost = Math.floor(Formulas.warpCost(Util.getCount("warpCounts", player.xuid)));
    if (isNaN(cost) || cost < 0) cost = 0;

    if (Eco.get(player) < cost) { sendMsg(player, "warp.nomoney", { cost: cost }); return; }
    if (!Eco.reduce(player, cost)) { sendMsg(player, "error.deduct"); return; }

    Util.addCount("warpCounts", player.xuid);
    player.teleport(w.x, w.y, w.z, w.dimid);
    sendMsg(player, "warp.success", { name: name, cost: cost });
    csvLog("Warp", player.realName, "Warped to " + name);
}

function sendWarpSetMenu(player) {
    let fm = mc.newSimpleForm().setTitle(tr(player, "warp.manage.title")).setContent(tr(player, "warp.manage.content"))
        .addButton(tr(player, "warp.manage.add_current"))
        .addButton(tr(player, "warp.manage.add_custom"))
        .addButton(tr(player, "warp.manage.edit"))
        .addButton(tr(player, "warp.manage.delete"));
    player.sendForm(fm, (pl, id) => {
        if (id == null) return;
        switch (id) {
            case 0: addWarpForm(pl, true); break;
            case 1: addWarpForm(pl, false); break;
            case 2: editWarpSelectForm(pl); break;
            case 3: deleteWarpSelectForm(pl); break;
        }
    });
}

function addWarpForm(player, isCurrent) {
    let fm = mc.newCustomForm().setTitle(tr(player, "warp.add.title"));
    fm.addInput(tr(player, "warp.add.name"), "", "");
    if (!isCurrent) {
        fm.addInput("X", "", "0").addInput("Y", "", "100").addInput("Z", "", "0");
        fm.addDropdown(tr(player, "warp.add.dim"), [tr(player, "back.dim_0"), tr(player, "back.dim_1"), tr(player, "back.dim_2")], 0);
    }
    fm.addInput(tr(player, "warp.add.icon"), tr(player, "warp.add.icon_ph"), "");

    player.sendForm(fm, (pl, data) => {
        if (data == null) return;
        let name = (data[0] || "").trim();
        if (name === "") return;
        let warps = getWarpsObj();
        if (warps[name]) { sendMsg(pl, "warp.add.exist"); return; }

        let newWarp = {};
        if (isCurrent) {
            let pos = pl.pos;
            newWarp = { x: pos.x, y: pos.y, z: pos.z, dimid: pos.dimid, icon: (data[1] || "").trim() };
        } else {
            let x = parseFloat(data[1]), y = parseFloat(data[2]), z = parseFloat(data[3]);
            if (isNaN(x) || isNaN(y) || isNaN(z)) { sendMsg(pl, "warp.invalid"); return; }
            newWarp = { x: x, y: y, z: z, dimid: data[4], icon: (data[5] || "").trim() };
        }
        warpDb.set(name, newWarp);
        sendMsg(pl, "warp.add.success", { name: name });
        csvLog("Warp", pl.realName, "Added warp " + name);
    });
}

function deleteWarpSelectForm(player) {
    let warps = getWarpsObj(), names = Object.keys(warps);
    if (names.length === 0) { sendMsg(player, "warp.none"); return; }

    sendPagedSimpleForm(player, {
        title: tr(player, "warp.del.title"),
        content: tr(player, "warp.del.content"),
        items: names,
        pageSize: 15,
        renderItem: (n, _i, curPl) => {
            let w = warps[n];
            return tr(curPl, "warp.btn", {
                name: n,
                dim: getDimName(curPl, w.dimid),
                x: Math.floor(w.x),
                y: Math.floor(w.y),
                z: Math.floor(w.z)
            });
        },
        onSelect: (pl, name) => {
            sendConfirmForm(
                pl,
                tr(pl, "warp.del.confirm_title"),
                tr(pl, "warp.del.confirm_desc", { name: name }),
                (pl2) => {
                    warpDb.delete(name);
                    sendMsg(pl2, "warp.del.success", { name: name });
                    csvLog("Warp", pl2.realName, "Deleted warp " + name);
                    deleteWarpSelectForm(pl2);
                },
                (pl2) => deleteWarpSelectForm(pl2)
            );
        },
        onBack: (pl) => sendWarpSetMenu(pl)
    });
}

function editWarpSelectForm(player) {
    let warps = getWarpsObj(), names = Object.keys(warps);
    if (names.length === 0) { sendMsg(player, "warp.none"); return; }

    let fm = mc.newSimpleForm().setTitle(tr(player, "warp.edit.title")).setContent(tr(player, "warp.manage.content"));
    names.forEach(n => fm.addButton(n));

    player.sendForm(fm, (pl, id) => {
        if (id == null) return;
        let tName = names[id], wData = warps[tName];
        let cfm = mc.newCustomForm().setTitle(tr(player, "warp.edit.title"))
            .addInput(tr(player, "warp.add.name"), "", tName)
            .addInput("X", "", wData.x.toString()).addInput("Y", "", wData.y.toString()).addInput("Z", "", wData.z.toString())
            .addDropdown(tr(player, "warp.add.dim"), [tr(player, "back.dim_0"), tr(player, "back.dim_1"), tr(player, "back.dim_2")], wData.dimid)
            .addInput(tr(player, "warp.add.icon"), tr(player, "warp.add.icon_ph"), wData.icon || "");

        pl.sendForm(cfm, (pl2, data) => {
            if (data == null) return;
            let newName = (data[0] || "").trim(), x = parseFloat(data[1]), y = parseFloat(data[2]), z = parseFloat(data[3]);
            if (newName === "" || isNaN(x) || isNaN(y) || isNaN(z)) { sendMsg(pl2, "warp.invalid"); return; }
            if (newName !== tName) warpDb.delete(tName);
            warpDb.set(newName, { x: x, y: y, z: z, dimid: data[4], icon: (data[5] || "").trim() });
            sendMsg(pl2, "warp.edit.success", { name: newName });
            csvLog("Warp", pl2.realName, "Edited warp " + newName);
        });
    });
}

function sendWarpForm(player) {
    let warps = getWarpsObj(), names = Object.keys(warps);
    if (names.length === 0) { sendMsg(player, "warp.none"); return; }

    let cost = Math.floor(Formulas.warpCost(Util.getCount("warpCounts", player.xuid)));
    if (isNaN(cost) || cost < 0) cost = 0;

    sendPagedSimpleForm(player, {
        title: tr(player, "warp.title"),
        content: tr(player, "warp.desc", { cost: cost }),
        items: names,
        pageSize: 15,
        renderItem: (n, _i, curPl) => {
            let w = warps[n];
            let text = tr(curPl, "warp.btn", {
                name: n,
                dim: getDimName(curPl, w.dimid),
                x: Math.floor(w.x),
                y: Math.floor(w.y),
                z: Math.floor(w.z)
            });
            return (w.icon && w.icon !== "") ? { text: text, image: w.icon } : text;
        },
        onSelect: (pl, name) => processWarpGo(pl, name)
    });
}

function registerTpaCommands() {
    let cmdTpa = mc.newCommand("tpa", "打开 TPA 传送菜单", PermType.Any);
    cmdTpa.setEnum("UE_TpaAction", ["to", "here"]);
    cmdTpa.optional("action", ParamType.Enum, "UE_TpaAction", "UE_TpaAction", 1);
    cmdTpa.optional("target", ParamType.Player);
    cmdTpa.overload([]);
    cmdTpa.overload(["action", "target"]);
    cmdTpa.setCallback((cmd, origin, out, results) => {
        if (!origin.player || origin.player.isSimulatedPlayer()) return;
        let pl = origin.player;
        if (!Util.acceptsTpa(pl.xuid)) { sendMsg(pl, "tpa.disabled"); return; }
        if (Util.hasPendingRequest(pl.xuid)) { sendMsg(pl, "tpa.pending"); return; }

        if (results.action && results.target) {
            if (!results.target.length) { sendMsg(pl, "tpa.target_not_found"); return; }
            let type = results.action === "to" ? 0 : 1;
            prepareTpaRequest(pl, results.target[0], type);
            return;
        }
        sendTpaForm(pl);
    });
    cmdTpa.setup();

    let cmdTpaCancel = mc.newCommand("tpacancel", "取消已发送的 TPA 请求", PermType.Any);
    cmdTpaCancel.overload([]);
    cmdTpaCancel.setCallback((cmd, origin) => {
        if (!origin.player || origin.player.isSimulatedPlayer()) return;
        let pl = origin.player, canceled = 0, refundTotal = 0;
        let rate = config.get("tpa").refundRate;
        for (let targetXuid in tpaQueue) {
            let queue = tpaQueue[targetXuid];
            for (let i = queue.length - 1; i >= 0; i--) {
                if (queue[i].senderXuid === pl.xuid) {
                    let req = queue.splice(i, 1)[0];
                    canceled++;
                    refundTotal += Math.floor(req.cost * rate);
                }
            }
        }
        if (canceled > 0) {
            if (refundTotal > 0) Eco.add(pl, refundTotal);
            let counts = dataDb.init("tpaCounts", {});
            let today = Util.getTodayStr();
            if (counts[pl.xuid] && counts[pl.xuid].date === today && counts[pl.xuid].count > 0) {
                counts[pl.xuid].count -= canceled; dataDb.set("tpaCounts", counts);
            }
            sendMsg(pl, "tpa.canceled", { count: canceled, refund: refundTotal });
            csvLog("TPA", pl.realName, `Canceled ${canceled} requests, refunded ${refundTotal}`);
        } else {
            sendMsg(pl, "tpa.cancel.none");
        }
    });
    cmdTpaCancel.setup();

    let cmdAc = mc.newCommand("ac", "同意 TPA 请求", PermType.Any);
    cmdAc.optional("target", ParamType.String);
    cmdAc.overload(["target"]);
    cmdAc.overload([]);
    cmdAc.setCallback((cmd, origin, out, results) => {
        if (origin.player && !origin.player.isSimulatedPlayer()) processTpaRequest(origin.player, true, results.target);
    });
    cmdAc.setup();

    let cmdDe = mc.newCommand("de", "拒绝 TPA 请求", PermType.Any);
    cmdDe.optional("target", ParamType.String);
    cmdDe.overload(["target"]);
    cmdDe.overload([]);
    cmdDe.setCallback((cmd, origin, out, results) => {
        if (origin.player && !origin.player.isSimulatedPlayer()) processTpaRequest(origin.player, false, results.target);
    });
    cmdDe.setup();

    let cmdTpaSet = mc.newCommand("tpaset", "开启/关闭 TPA", PermType.Any);
    cmdTpaSet.overload([]);
    cmdTpaSet.setCallback((cmd, origin) => {
        if (!origin.player || origin.player.isSimulatedPlayer()) return;
        let xuid = origin.player.xuid, settings = dataDb.init("tpaSettings", {}), current = Util.acceptsTpa(xuid);
        settings[xuid] = !current;
        dataDb.set("tpaSettings", settings);
        sendMsg(origin.player, !current ? "tpa.set.on" : "tpa.set.off");
    });
    cmdTpaSet.setup();
}

function prepareTpaRequest(pl, targetPlayer, type) {
    if (!targetPlayer) { sendMsg(pl, "tpa.target_offline"); return; }
    if (targetPlayer.xuid === pl.xuid) { sendMsg(pl, "tpa.self"); return; }
    if (!Util.acceptsTpa(targetPlayer.xuid)) { sendMsg(pl, "tpa.target_disabled", { name: targetPlayer.realName }); return; }

    let cond = config.get("tpa").conditions;
    if (cond.enableLimits) {
        let targetBal = cond.sbName ? Eco.getSpecific(targetPlayer, cond.sbName) : Eco.get(targetPlayer);
        let senderBal = cond.sbName ? Eco.getSpecific(pl, cond.sbName) : Eco.get(pl);
        if (targetBal < cond.targetMinMoney) { sendMsg(pl, "tpa.limit.target"); return; }
        if (senderBal < cond.senderMinMoney) { sendMsg(pl, "tpa.limit.sender"); return; }
    }

    let cost = Math.floor(Formulas.tpaCost(Util.getCount("tpaCounts", pl.xuid)));
    if (isNaN(cost) || cost < 0) cost = 0;

    if (Eco.get(pl) < cost) { sendMsg(pl, "tpa.fee.insufficient", { cost: cost }); return; }
    sendTpaConfirmForm(pl, targetPlayer.xuid, targetPlayer.realName, type, cost);
}

function sendTpaForm(player) {
    let onlinePlayers = mc.getOnlinePlayers().filter(p => p.xuid !== player.xuid);
    if (onlinePlayers.length === 0) { sendMsg(player, "tpa.no_players"); return; }

    let pList = onlinePlayers.map(p => ({ xuid: p.xuid, name: p.realName }));
    let fm = mc.newCustomForm()
        .setTitle(tr(player, "tpa.form.title"))
        .addLabel(tr(player, "tpa.form.desc"))
        .addDropdown(tr(player, "tpa.form.target"), pList.map(i => i.name), 0)
        .addDropdown(tr(player, "tpa.form.type"), [tr(player, "tpa.form.type.tpa"), tr(player, "tpa.form.type.tpahere")], 0);

    player.sendForm(fm, (pl, data) => {
        if (data == null) return;
        let targetInfo = pList[data[1]], type = data[2];
        prepareTpaRequest(pl, mc.getPlayer(targetInfo.xuid), type);
    });
}

function sendTpaConfirmForm(sender, targetXuid, targetName, type, cost) {
    let typeStr = tr(sender, type === 0 ? "tpa.type.to_target" : "tpa.type.to_me", { name: targetName });
    let fm = mc.newSimpleForm()
        .setTitle(tr(sender, "tpa.confirm.title"))
        .setContent(tr(sender, "tpa.confirm.desc", { type: typeStr, cost: cost }))
        .addButton(tr(sender, "tpa.confirm.btn.yes"))
        .addButton(tr(sender, "tpa.confirm.btn.no"));

    sender.sendForm(fm, (pl, id) => {
        if (id == null || id === 1) return;
        let targetPlayer = mc.getPlayer(targetXuid);
        if (!targetPlayer) { sendMsg(pl, "tpa.target_offline"); return; }
        if (!Eco.reduce(pl, cost)) { sendMsg(pl, "error.deduct"); return; }
        Util.addCount("tpaCounts", pl.xuid);

        let req = {
            id: system.randomGuid(),
            senderXuid: pl.xuid, senderName: pl.realName, targetXuid: targetXuid, targetName: targetPlayer.realName,
            type: type, cost: cost, expireTick: currentTick + (config.get("tpa").timeoutSeconds * 20)
        };

        if (!tpaQueue[targetXuid]) tpaQueue[targetXuid] = [];
        tpaQueue[targetXuid].push(req);
        sendMsg(pl, "tpa.sent", { cost: cost });
        csvLog("TPA", pl.realName, `Sent TPA request to ${targetName}`);

        targetPlayer.tell(
            tr(targetPlayer, "tpa.receive.title") +
            tr(targetPlayer, "tpa.receive.msg1", { name: pl.realName, type: tr(targetPlayer, type === 0 ? "tpa.receive.type.tpa" : "tpa.receive.type.tpahere") }) + "\n" +
            tr(targetPlayer, "tpa.receive.msg2") +
            tr(targetPlayer, "tpa.receive.footer")
        );
        if (config.get("tpa").toastNotify !== false) {
            let typeLabel = tr(targetPlayer, type === 0 ? "tpa.receive.type.tpa" : "tpa.receive.type.tpahere");
            targetPlayer.sendToast(
                tr(targetPlayer, "tpa.toast.title"),
                tr(targetPlayer, "tpa.toast.body", { name: pl.realName, type: typeLabel })
            );
        }
    });
}

function processTpaRequest(targetPlayer, isAccept, specificTargetName) {
    let queue = tpaQueue[targetPlayer.xuid];
    if (!queue || queue.length === 0) { sendMsg(targetPlayer, "tpa.no_pending"); return; }

    let reqIndex = specificTargetName ? queue.findIndex(r => r.senderName.toLowerCase() === specificTargetName.toLowerCase()) : 0;
    if (reqIndex === -1) { sendMsg(targetPlayer, "tpa.not_found", { name: specificTargetName }); return; }

    let req = queue.splice(reqIndex, 1)[0], senderPlayer = mc.getPlayer(req.senderXuid);

    if (!isAccept) {
        sendMsg(targetPlayer, "tpa.rejected.target", { name: req.senderName });
        if (senderPlayer) sendMsg(senderPlayer, "tpa.rejected.sender", { name: targetPlayer.realName });
        return;
    }

    if (!senderPlayer) { sendMsg(targetPlayer, "tpa.target_offline"); return; }
    sendMsg(targetPlayer, "tpa.accepted.target", { name: req.senderName });
    sendMsg(senderPlayer, "tpa.accepted.sender", { name: targetPlayer.realName });

    req.type === 0 ? senderPlayer.teleport(targetPlayer.pos.x, targetPlayer.pos.y, targetPlayer.pos.z, targetPlayer.pos.dimid) : targetPlayer.teleport(senderPlayer.pos.x, senderPlayer.pos.y, senderPlayer.pos.z, senderPlayer.pos.dimid);
    csvLog("TPA", targetPlayer.realName, `Accepted TPA from ${req.senderName}`);
}

function sendNoticeForm(player, content, noticeHash, isManual = false) {
    let fm = mc.newSimpleForm().setTitle(tr(player, "notice.title")).setContent(content);
    fm.addButton(tr(player, "notice.btn.ok"));
    if (!isManual) fm.addButton(tr(player, "notice.btn.never"));

    player.sendForm(fm, (pl, id) => {
        if (!isManual && id === 1) {
            let reads = dataDb.init("noticeReads", {});
            reads[pl.xuid] = noticeHash;
            dataDb.set("noticeReads", reads);
            sendMsg(pl, "notice.set_never");
        }
    });
}

function registerNoticeCommand() {
    let cmdNotice = mc.newCommand("notice", "查看服务器公告", PermType.Any);
    cmdNotice.overload([]);
    cmdNotice.setCallback((cmd, origin) => {
        if (origin.player && !origin.player.isSimulatedPlayer()) {
            let currentNotice = config.get("notice").content;
            let noticeHash = data.toMD5(currentNotice);
            sendNoticeForm(origin.player, currentNotice, noticeHash, true);
        }
    });
    cmdNotice.setup();
}

let motdTaskId = null;
let motdIndex = 0;
function startDynamicMotd() {
    let cfg = config.get("motd");
    if (!cfg.enabled || !cfg.list || cfg.list.length === 0) return;

    motdTaskId = setInterval(() => {
        let text = cfg.list[motdIndex];
        let onlineCount = mc.getOnlinePlayers().length;
        text = text.replace(/{online}/g, onlineCount.toString()).replace(/{tps}/g, getAvgTps(1));
        mc.setMotd(text);
        motdIndex = (motdIndex + 1) % cfg.list.length;
    }, Math.max(1000, cfg.intervalSeconds * 1000));
}

function registerMoneyCommands() {
    let cmdMoney = mc.newCommand("moneysystem", "打开经济系统菜单", PermType.Any);
    cmdMoney.overload([]);
    cmdMoney.setCallback((cmd, origin) => {
        if (origin.player && !origin.player.isSimulatedPlayer()) sendMoneyMainForm(origin.player);
    });
    cmdMoney.setup();
}

function sendMoneyMainForm(player) {
    let fm = mc.newSimpleForm().setTitle(tr(player, "eco.main.title")).setContent(tr(player, "eco.main.desc", { balance: Eco.get(player) }))
        .addButton(tr(player, "eco.main.btn.transfer")).addButton(tr(player, "eco.main.btn.close"));
    player.sendForm(fm, (pl, id) => { if (id === 0) sendTransferForm(pl); });
}

function sendTransferForm(player) {
    let onlinePlayers = mc.getOnlinePlayers().filter(p => p.xuid !== player.xuid);
    let pList = onlinePlayers.map(p => ({ xuid: p.xuid, name: p.realName }));
    pList.unshift({ xuid: null, name: tr(player, "eco.transfer.offline_search_hint") });

    let taxRate = config.get("economy").transferTaxRate;
    let fm = mc.newCustomForm()
        .setTitle(tr(player, "eco.transfer.title"))
        .addLabel(tr(player, "eco.transfer.desc", { tax: (taxRate * 100).toFixed(1) }))
        .addDropdown(tr(player, "eco.transfer.target"), pList.map(i => i.name), 0)
        .addInput(tr(player, "eco.transfer.search_input"), tr(player, "eco.transfer.search_ph"), "")
        .addInput(tr(player, "eco.transfer.amount"), "100", "100")
        .addInput(tr(player, "eco.transfer.note_input"), tr(player, "eco.transfer.note_ph"), "");

    player.sendForm(fm, (pl, data) => {
        if (data == null) return;
        let dropdownSelection = data[1];
        let searchName = (data[2] || "").trim();
        let amount = parseInt(data[3]);
        let note = (data[4] || "").trim();

        if (isNaN(amount) || amount <= 0) { sendMsg(pl, "eco.transfer.invalid"); return; }
        if (note.length > 50) { pl.tell(PREFIX + tr(pl, "eco.transfer.note_toolong")); return; }
        if (!checkWordFilter(note)) { sendMsg(pl, "wordfilter.blocked"); return; }

        let tax = Math.floor(amount * taxRate), totalCost = amount + tax;
        if (Eco.get(pl) < totalCost) { sendMsg(pl, "eco.transfer.insufficient", { cost: totalCost, amount: amount, tax: tax }); return; }

        if (searchName !== "") {
            let minLen = config.get("playerDatabase").queryMinLength || 3;
            if (searchName.length < minLen) { pl.tell(PREFIX + tr(pl, "eco.transfer.search_tooshort", { min: minLen })); return; }

            let matches = PdbIndex.search(searchName, "name")
                .filter(e => e.xuid !== pl.xuid)
                .map(e => ({ xuid: e.xuid, data: e }));

            if (matches.length === 0) { pl.tell(PREFIX + tr(pl, "eco.transfer.search_none")); return; }
            if (matches.length === 1) {
                sendTransferConfirmForm(pl, matches[0].xuid, matches[0].data.name, amount, totalCost, tax, note);
            } else {
                sendTransferSelectMatchForm(pl, matches, amount, totalCost, tax, note);
            }
        } else {
            if (dropdownSelection === 0) { pl.tell(PREFIX + tr(pl, "eco.transfer.err.noselect")); return; }
            let targetInfo = pList[dropdownSelection];
            sendTransferConfirmForm(pl, targetInfo.xuid, targetInfo.name, amount, totalCost, tax, note);
        }
    });
}

function sendTransferSelectMatchForm(player, matches, amount, totalCost, tax, note) {
    let fm = mc.newSimpleForm().setTitle(tr(player, "eco.transfer.select.title")).setContent(tr(player, "eco.transfer.select.desc"));
    matches.forEach(m => {
        let lastOn = m.data.lastOnlineTime ? fmtTime(m.data.lastOnlineTime) : tr(player, "general.unknown");
        fm.addButton(`${m.data.name}\n${tr(player, "eco.transfer.last_online", { time: lastOn })}`);
    });
    player.sendForm(fm, (pl, id) => {
        if (id == null) return;
        sendTransferConfirmForm(pl, matches[id].xuid, matches[id].data.name, amount, totalCost, tax, note);
    });
}

function sendTransferConfirmForm(player, targetXuid, targetName, amount, totalCost, tax, note) {
    let fm = mc.newSimpleForm()
        .setTitle(tr(player, "eco.transfer.confirm.title"))
        .setContent(tr(player, "eco.transfer.confirm.desc", { name: targetName, amount: amount, tax: tax, total: totalCost, note: note || tr(player, "general.none") }))
        .addButton(tr(player, "eco.transfer.confirm.yes"))
        .addButton(tr(player, "eco.transfer.confirm.no"));

    player.sendForm(fm, (pl, id) => {
        if (id !== 0) return;
        if (Eco.get(pl) < totalCost) { sendMsg(pl, "eco.transfer.insufficient", { cost: totalCost, amount: amount, tax: tax }); return; }

        if (Eco.reduce(pl, totalCost)) {
            let targetPlayer = mc.getPlayer(targetXuid);
            if (targetPlayer) {
                if (Eco.add(targetPlayer, amount)) {
                    sendMsg(pl, "eco.transfer.success.sender", { name: targetPlayer.realName, amount: amount, tax: tax });
                    targetPlayer.tell(PREFIX + tr(targetPlayer, "eco.receive.online", { amount: amount, sender: pl.realName, note: note || tr(targetPlayer, "general.none") }));
                    csvLog("Transfer", pl.realName, `Sent ${amount} to ${targetPlayer.realName} with tax ${tax} (Note: ${note})`);
                } else {
                    Eco.add(pl, totalCost);
                    sendMsg(pl, "eco.transfer.rollback");
                }
            } else {
                let ecoType = config.get("economy").type;
                if (ecoType === "llmoney") {
                    if (money.add(targetXuid, amount)) {
                        sendMsg(pl, "eco.transfer.success.sender", { name: targetName, amount: amount, tax: tax });
                        csvLog("TransferOfflineLL", pl.realName, `Sent ${amount} to offline ${targetName} with tax ${tax} (Note: ${note})`);
                    } else {
                        Eco.add(pl, totalCost);
                        sendMsg(pl, "eco.transfer.rollback");
                    }
                } else {
                    let offDb = JSON.parse(offlineDb.read() || "{}");
                    if (!offDb[targetXuid]) offDb[targetXuid] = [];
                    let tm = system.getTimeStr();
                    offDb[targetXuid].push({
                        senderName: pl.realName,
                        senderXuid: pl.xuid,
                        amount: amount,
                        time: tm,
                        note: note
                    });
                    offlineDb.write(JSON.stringify(offDb, null, 4));
                    sendMsg(pl, "eco.transfer.success.sender", { name: targetName, amount: amount, tax: tax });
                    pl.tell(PREFIX + tr(pl, "eco.transfer.offline_pending"));
                    csvLog("TransferOffline", pl.realName, `Sent ${amount} to offline ${targetName} with tax ${tax} (Note: ${note})`);
                }
            }
        } else {
            sendMsg(pl, "eco.transfer.fail");
        }
    });
}

function registerLangCommands() {
    let cmdLang = mc.newCommand("languagesue", "切换语言 / Switch Language", PermType.Any);
    cmdLang.overload([]);
    cmdLang.setCallback((cmd, origin) => {
        if (!origin.player || origin.player.isSimulatedPlayer()) return;
        let files = File.getFilesList(LANG_PATH) || [], langs = files.map(f => f.replace(".json", ""));
        if (!langs.includes("zh_CN")) langs.push("zh_CN");
        langs = [...new Set(langs)];

        let fm = mc.newSimpleForm().setTitle(tr(origin.player, "lang.title")).setContent(tr(origin.player, "lang.desc"));
        langs.forEach(l => fm.addButton(l));

        origin.player.sendForm(fm, (pl, id) => {
            if (id == null) return;
            let pLangs = dataDb.init("playerLangs", {});
            pLangs[pl.xuid] = langs[id];
            dataDb.set("playerLangs", pLangs);
            sendMsg(pl, "lang.switched", { lang: langs[id] });
        });
    });
    cmdLang.setup();
}

function setupDynamicCmd(cmdName, cmdData) {
    let dynCmd = mc.newCommand(cmdName, cmdData.desc || "自定义映射命令", PermType.Any);
    if (cmdData.alias && cmdData.alias !== "") {
        dynCmd.setAlias(cmdData.alias);
    }

    if (cmdData.hasArgs) {
        dynCmd.optional("args", ParamType.RawText);
        dynCmd.overload(["args"]);
    }
    dynCmd.overload([]);

    dynCmd.setCallback((cmd, origin, out, results) => {
        if (!origin.player || origin.player.isSimulatedPlayer()) return;

        let liveCmds = cusCmdDb.get("list") || {};
        if (!liveCmds[cmdName]) {
            out.error(tr(origin.player, "cuscmd.error.deleted"));
            return;
        }

        let liveData = liveCmds[cmdName];
        let finalCmd = liveData.targetCmd.replace(/%name%/g, '"' + origin.player.realName + '"');

        if (liveData.hasArgs && results.args) {
            finalCmd += " " + results.args;
        }

        if (liveData.runAsConsole) {
            mc.runcmd(finalCmd);
        } else {
            origin.player.runcmd(finalCmd);
        }
    });
    dynCmd.setup();
}

function registerCusCmdSys() {
    let cmds = cusCmdDb.get("list") || {};
    for (let cmdName in cmds) {
        try {
            setupDynamicCmd(cmdName, cmds[cmdName]);
        } catch (e) {
            logger.warn(`动态映射命令 /${cmdName} 注册失败，该命令可能已被占用。`);
        }
    }

    let manageCmd = mc.newCommand("customcommand", "自定义命令管理后台", PermType.GameMasters);
    manageCmd.setAlias("cuscmd");
    manageCmd.overload([]);
    manageCmd.setCallback((cmd, origin) => {
        if (!origin.player || origin.player.isSimulatedPlayer()) return;
        sendCusCmdManageForm(origin.player);
    });
    manageCmd.setup();
}

function sendCusCmdManageForm(player) {
    let fm = mc.newSimpleForm()
        .setTitle(tr(player, "cuscmd.manage.title"))
        .setContent(tr(player, "cuscmd.manage.desc"))
        .addButton(tr(player, "cuscmd.manage.create"))
        .addButton(tr(player, "cuscmd.manage.delete"));

    player.sendForm(fm, (pl, id) => {
        if (id === 0) sendCusCmdCreateForm(pl);
        else if (id === 1) {
            let isSuper = config.get("customCommands").superAdmins.includes(pl.xuid);
            if (!isSuper) {
                pl.tell(PREFIX + tr(pl, "cuscmd.error.perm"));
                return;
            }
            sendCusCmdDeleteForm(pl);
        }
    });
}

function sendCusCmdCreateForm(player) {
    let fm = mc.newCustomForm()
        .setTitle(tr(player, "cuscmd.manage.create"))
        .addInput(tr(player, "cuscmd.form.name"), tr(player, "cuscmd.form.name_ph"))
        .addInput(tr(player, "cuscmd.form.desc"), tr(player, "cuscmd.form.desc_ph"), tr(player, "cuscmd.form.desc_def"))
        .addInput(tr(player, "cuscmd.form.alias"), tr(player, "cuscmd.form.alias_ph"))
        .addInput(tr(player, "cuscmd.form.target"), tr(player, "cuscmd.form.target_ph"))
        .addDropdown(tr(player, "cuscmd.form.executor"), [tr(player, "cuscmd.form.exec_player"), tr(player, "cuscmd.form.exec_console")], 0)
        .addSwitch(tr(player, "cuscmd.form.append"), false);

    player.sendForm(fm, (pl, data) => {
        if (data == null) return;
        let cmdName = (data[0] || "").trim();
        let desc = (data[1] || "").trim();
        let alias = (data[2] || "").trim();
        let targetCmd = (data[3] || "").trim();
        let runAsConsole = (data[4] === 1);
        let hasArgs = data[5];

        if (!/^[a-z0-9]+$/.test(cmdName)) {
            pl.tell(PREFIX + tr(pl, "cuscmd.err.name_invalid"));
            return;
        }
        if (/^\d+$/.test(cmdName)) {
            pl.tell(PREFIX + tr(pl, "cuscmd.err.name_num"));
            return;
        }
        if (alias !== "" && !/^[a-z0-9]+$/.test(alias)) {
            pl.tell(PREFIX + tr(pl, "cuscmd.err.alias_invalid"));
            return;
        }
        if (alias !== "" && /^\d+$/.test(alias)) {
            pl.tell(PREFIX + tr(pl, "cuscmd.err.alias_num"));
            return;
        }
        if (targetCmd === "") {
            pl.tell(PREFIX + tr(pl, "cuscmd.err.target_empty"));
            return;
        }

        let isSuper = config.get("customCommands").superAdmins.includes(pl.xuid);
        if (runAsConsole && !isSuper) {
            pl.tell(PREFIX + tr(pl, "cuscmd.err.admin_only"));
            return;
        }

        let cmds = cusCmdDb.get("list") || {};
        if (cmds[cmdName]) {
            pl.tell(PREFIX + tr(pl, "cuscmd.err.exists"));
            return;
        }

        let cmdData = {
            alias: alias,
            desc: desc,
            targetCmd: targetCmd,
            runAsConsole: runAsConsole,
            hasArgs: hasArgs
        };

        cmds[cmdName] = cmdData;
        cusCmdDb.set("list", cmds);

        try {
            setupDynamicCmd(cmdName, cmdData);
            pl.tell(PREFIX + tr(pl, "cuscmd.success.create", { cmd: cmdName }));
            csvLog("CustomCommand", pl.realName, "Created CMD map " + cmdName);
        } catch (e) {
            pl.tell(PREFIX + tr(pl, "cuscmd.err.conflict"));
        }
    });
}

function sendCusCmdDeleteForm(player) {
    let cmds = cusCmdDb.get("list") || {};
    let names = Object.keys(cmds);
    if (names.length === 0) {
        player.tell(PREFIX + tr(player, "cuscmd.del.none"));
        return;
    }

    let fm = mc.newSimpleForm()
        .setTitle(tr(player, "cuscmd.manage.delete"))
        .setContent(tr(player, "cuscmd.del.desc"));

    names.forEach(n => fm.addButton("/" + n));

    player.sendForm(fm, (pl, id) => {
        if (id == null) return;
        let delName = names[id];

        let freshCmds = cusCmdDb.get("list") || {};
        if (freshCmds[delName]) {
            delete freshCmds[delName];
            cusCmdDb.set("list", freshCmds);
            pl.tell(PREFIX + tr(pl, "cuscmd.success.delete", { cmd: delName }));
            csvLog("CustomCommand", pl.realName, "Revoked CMD map " + delName);
        }
    });
}

function enterSpectate(admin, targetPlayer) {
    if (!spectateBackup[admin.xuid]) {
        let pos = admin.pos;
        spectateBackup[admin.xuid] = {
            x: pos.x,
            y: pos.y,
            z: pos.z,
            dimid: pos.dimid,
            gameMode: admin.gameMode
        };
    }
    admin.setGameMode(6);
    admin.teleport(targetPlayer.pos.x, targetPlayer.pos.y, targetPlayer.pos.z, targetPlayer.pos.dimid);
    admin.tell(PREFIX + tr(admin, "pm.success.look", { name: targetPlayer.realName }));
    csvLog("PM_Look", admin.realName, `Spectated ${targetPlayer.realName}`);
}

function exitSpectate(admin) {
    let bk = spectateBackup[admin.xuid];
    if (!bk) {
        admin.tell(PREFIX + tr(admin, "pm.err.not_looking"));
        return;
    }
    admin.setGameMode(bk.gameMode);
    admin.teleport(bk.x, bk.y, bk.z, bk.dimid);
    delete spectateBackup[admin.xuid];
    admin.tell(PREFIX + tr(admin, "pm.success.unlook", { mode: getGameModeName(admin, bk.gameMode) }));
    csvLog("PM_Unlook", admin.realName, `Exited spectate to ${bk.dimid}:${Math.floor(bk.x)},${Math.floor(bk.y)},${Math.floor(bk.z)}`);
}

function registerPlayerManageCommands() {
    let cmdPM = mc.newCommand("playermanage", "Player Management System", PermType.GameMasters);
    cmdPM.setAlias("pmanage");
    cmdPM.setEnum("UE_PMSelfAction", ["unlook"]);
    cmdPM.setEnum("UE_PMAction", ["look", "tp", "tphere", "talkas", "cmdas", "money", "gm", "heal", "status", "crash"]);
    cmdPM.optional("selfAction", ParamType.Enum, "UE_PMSelfAction", "UE_PMSelfAction", 1);
    cmdPM.optional("target", ParamType.Player);
    cmdPM.optional("action", ParamType.Enum, "UE_PMAction", "UE_PMAction", 1);
    cmdPM.optional("content", ParamType.RawText);
    cmdPM.overload([]);
    cmdPM.overload(["selfAction"]);
    cmdPM.overload(["target"]);
    cmdPM.overload(["target", "action"]);
    cmdPM.overload(["target", "action", "content"]);

    cmdPM.setCallback((cmd, origin, out, results) => {
        let admin = origin.player;
        let opName = admin ? admin.realName : "Console";

        if (results.selfAction === "unlook") {
            if (!admin) { out.error(tr(null, "error.player_only")); return; }
            exitSpectate(admin);
            return;
        }

        if (!results.target) {
            if (!admin) { out.error(tr(null, "error.player_only")); return; }
            sendPMMainMenu(admin);
            return;
        }
        if (results.target.length === 0) {
            if (admin) admin.tell(PREFIX + tr(admin, "pm.err.not_found"));
            else out.error(tr(null, "pm.err.not_found").replace(/§[0-9a-fk-or]/g, ""));
            return;
        }
        let targetPlayer = results.target[0];

        if (!results.action) {
            if (!admin) { out.error(tr(null, "error.player_only")); return; }
            sendPMTargetMenu(admin, targetPlayer.xuid);
            return;
        }

        let action = results.action.toLowerCase();
        let content = results.content || "";
        let reply = (msg) => {
            if (admin) admin.tell(PREFIX + msg);
            else out.success(msg.replace(/§[0-9a-fk-or]/g, ""));
        };

        switch (action) {
            case "look":
                if (!admin) { out.error(tr(null, "error.player_only")); return; }
                enterSpectate(admin, targetPlayer);
                break;
            case "tp":
                if (!admin) { out.error(tr(null, "error.player_only")); return; }
                admin.teleport(targetPlayer.pos.x, targetPlayer.pos.y, targetPlayer.pos.z, targetPlayer.pos.dimid);
                reply(tr(admin, "pm.success.tp", { name: targetPlayer.realName }));
                csvLog("PM_Tp", opName, `Teleported to ${targetPlayer.realName}`);
                break;
            case "tphere":
                if (!admin) { out.error(tr(null, "error.player_only")); return; }
                targetPlayer.teleport(admin.pos.x, admin.pos.y, admin.pos.z, admin.pos.dimid);
                reply(tr(admin, "pm.success.tphere", { name: targetPlayer.realName }));
                csvLog("PM_TpHere", opName, `Teleported ${targetPlayer.realName} to admin`);
                break;
            case "talkas":
                if (content !== "") {
                    targetPlayer.talkAs(content);
                    csvLog("PM_TalkAs", opName, `${targetPlayer.realName}: ${content}`);
                }
                break;
            case "cmdas":
                if (content !== "") {
                    let runStr = content.startsWith("/") ? content.substring(1) : content;
                    targetPlayer.runcmd(runStr);
                    csvLog("PM_CmdAs", opName, `${targetPlayer.realName}: /${runStr}`);
                }
                break;
            case "money":
                let amt = parseInt(content, 10);
                if (!isNaN(amt) && amt !== 0) {
                    let current = Eco.get(targetPlayer);
                    Eco.set(targetPlayer, current + amt);
                    reply(tr(admin, "pm.success.money", { amount: amt }));
                    csvLog("PM_Money", opName, `Adjusted ${targetPlayer.realName} by ${amt}`);
                }
                break;
            case "gm":
                let gm = parseInt(content, 10);
                if ([0, 1, 2, 6].includes(gm)) {
                    targetPlayer.setGameMode(gm);
                    let gmName = getGameModeName(admin, gm);
                    reply(tr(admin, "pm.success.gm", { name: targetPlayer.realName, mode: gmName }));
                    csvLog("PM_GameMode", opName, `Set ${targetPlayer.realName} gamemode to ${gm}`);
                }
                break;
            case "heal":
                targetPlayer.setHealth(targetPlayer.maxHealth);
                targetPlayer.setHungry(20);
                reply(tr(admin, "pm.success.heal", { name: targetPlayer.realName }));
                csvLog("PM_Heal", opName, `Healed ${targetPlayer.realName}`);
                break;
            case "status":
                if (!admin) { out.error(tr(null, "error.player_only")); return; }
                sendPMStatusMenu(admin, targetPlayer.xuid);
                break;
            case "crash":
                targetPlayer.crash();
                reply(tr(admin, "pm.success.crash"));
                csvLog("PM_Crash", opName, `Crashed ${targetPlayer.realName}`);
                break;
            default:
                reply(tr(admin, "pm.err.unknown_action"));
                break;
        }
    });
    cmdPM.setup();
}

function sendPMMainMenu(admin) {
    let onlinePlayers = mc.getOnlinePlayers().filter(p => !p.isSimulatedPlayer());
    let now = Date.now();
    let activeBansCount = (banDb.get("list") || []).filter(b => !b.expireTime || b.expireTime >= now).length;
    let spectateTip = spectateBackup[admin.xuid] ? tr(admin, "pm.main.spectate_tip") : "";
    let desc = tr(admin, "pm.main.overview", {
        online: onlinePlayers.length,
        total: PdbIndex.entries.size,
        bans: activeBansCount,
        exempts: getExemptIps().length,
        spectateTip: spectateTip
    });

    let pdbEnabled = !!(config.get("playerDatabase") && config.get("playerDatabase").enabled);
    let fm = mc.newSimpleForm().setTitle(tr(admin, "pm.main.title")).setContent(desc);
    let actions = [];

    if (spectateBackup[admin.xuid]) {
        fm.addButton(tr(admin, "pm.main.btn.unlook"));
        actions.push((pl) => { exitSpectate(pl); sendPMMainMenu(pl); });
    }
    fm.addButton(tr(admin, "pm.main.btn.online", { count: onlinePlayers.length }));
    actions.push((pl) => sendPMOnlineListMenu(pl, (pl2) => sendPMMainMenu(pl2)));

    if (pdbEnabled) {
        fm.addButton(tr(admin, "pm.main.btn.search"));
        actions.push((pl) => sendPDBSearchForm(pl, (pl2) => sendPMMainMenu(pl2)));
    }

    fm.addButton(tr(admin, "pm.main.btn.bans"));
    actions.push((pl) => sendUnbanForm(pl, (pl2) => sendPMMainMenu(pl2)));

    fm.addButton(tr(admin, "pm.main.btn.exempt"));
    actions.push((pl) => sendExemptIpMenu(pl, (pl2) => sendPMMainMenu(pl2)));

    if (pdbEnabled) {
        fm.addButton(tr(admin, "pm.main.btn.pdb"));
        actions.push((pl) => sendPDBMenu(pl, (pl2) => sendPMMainMenu(pl2)));
    }

    admin.sendForm(fm, (pl, id) => {
        if (id != null && actions[id]) actions[id](pl);
    });
}

function sendPMOnlineListMenu(admin, onBack) {
    let players = mc.getOnlinePlayers().filter(p => !p.isSimulatedPlayer());
    if (players.length === 0) {
        admin.tell(PREFIX + tr(admin, "pm.err.no_online"));
        if (onBack) onBack(admin);
        return;
    }

    let banLookup = buildActiveBanLookup();
    let pList = players.map(p => {
        let dv = p.getDevice();
        let activeBan = banLookup.find(p.xuid, p.realName);
        return {
            xuid: p.xuid,
            name: p.realName,
            dim: getDimName(admin, p.pos.dimid),
            ping: dv ? dv.avgPing : "-",
            bal: Eco.get(p),
            banTag: activeBan ? (" §c[" + tr(admin, "general.banned") + "]") : ""
        };
    });

    sendPagedSimpleForm(admin, {
        title: tr(admin, "pm.online.title"),
        content: tr(admin, "pm.main.desc"),
        items: pList,
        pageSize: 15,
        renderItem: (item, _i, pl) => tr(pl, "pm.online.btn", item),
        onSelect: (pl, item) => sendPMTargetMenu(pl, item.xuid, (pl2) => sendPMOnlineListMenu(pl2, onBack)),
        onBack: onBack || null
    });
}

function sendPMTeleportMenu(admin, targetXuid, onBack) {
    let targetPlayer = mc.getPlayer(targetXuid);
    if (!targetPlayer) {
        admin.tell(PREFIX + tr(admin, "pm.err.offline"));
        if (onBack) onBack(admin);
        return;
    }
    let fm = mc.newSimpleForm()
        .setTitle(tr(admin, "pm.tp.title", { name: targetPlayer.realName }))
        .addButton(tr(admin, "pm.tp.btn.to"))
        .addButton(tr(admin, "pm.tp.btn.here"))
        .addButton(tr(admin, "general.back"));
    admin.sendForm(fm, (pl, id) => {
        if (id == null || id === 2) {
            if (onBack) onBack(pl);
            return;
        }
        let fresh = mc.getPlayer(targetXuid);
        if (!fresh) {
            pl.tell(PREFIX + tr(pl, "pm.err.offline"));
            if (onBack) onBack(pl);
            return;
        }
        if (id === 0) {
            pl.teleport(fresh.pos.x, fresh.pos.y, fresh.pos.z, fresh.pos.dimid);
            pl.tell(PREFIX + tr(pl, "pm.success.tp", { name: fresh.realName }));
            csvLog("PM_Tp", pl.realName, `Teleported to ${fresh.realName}`);
        } else if (id === 1) {
            fresh.teleport(pl.pos.x, pl.pos.y, pl.pos.z, pl.pos.dimid);
            pl.tell(PREFIX + tr(pl, "pm.success.tphere", { name: fresh.realName }));
            csvLog("PM_TpHere", pl.realName, `Teleported ${fresh.realName} to admin`);
        }
        if (onBack) onBack(pl);
    });
}

function sendPMGameModeMenu(admin, targetXuid, onBack) {
    let targetPlayer = mc.getPlayer(targetXuid);
    if (!targetPlayer) {
        admin.tell(PREFIX + tr(admin, "pm.err.offline"));
        if (onBack) onBack(admin);
        return;
    }
    let fm = mc.newSimpleForm()
        .setTitle(tr(admin, "pm.gm.title", { name: targetPlayer.realName }))
        .addButton(tr(admin, "pm.gm.btn.0"))
        .addButton(tr(admin, "pm.gm.btn.1"))
        .addButton(tr(admin, "pm.gm.btn.2"))
        .addButton(tr(admin, "pm.gm.btn.6"))
        .addButton(tr(admin, "pm.gm.btn.heal"))
        .addButton(tr(admin, "general.back"));
    let modes = [0, 1, 2, 6];
    admin.sendForm(fm, (pl, id) => {
        if (id == null || id === 5) {
            if (onBack) onBack(pl);
            return;
        }
        let fresh = mc.getPlayer(targetXuid);
        if (!fresh) {
            pl.tell(PREFIX + tr(pl, "pm.err.offline"));
            if (onBack) onBack(pl);
            return;
        }
        if (id >= 0 && id <= 3) {
            let gm = modes[id];
            fresh.setGameMode(gm);
            pl.tell(PREFIX + tr(pl, "pm.success.gm", { name: fresh.realName, mode: getGameModeName(pl, gm) }));
            csvLog("PM_GameMode", pl.realName, `Set ${fresh.realName} gamemode to ${gm}`);
        } else if (id === 4) {
            fresh.setHealth(fresh.maxHealth);
            fresh.setHungry(20);
            pl.tell(PREFIX + tr(pl, "pm.success.heal", { name: fresh.realName }));
            csvLog("PM_Heal", pl.realName, `Healed ${fresh.realName}`);
        }
        sendPMGameModeMenu(pl, targetXuid, onBack);
    });
}

function sendPMPuppetMenu(admin, targetXuid, onBack) {
    let targetPlayer = mc.getPlayer(targetXuid);
    if (!targetPlayer) {
        admin.tell(PREFIX + tr(admin, "pm.err.offline"));
        if (onBack) onBack(admin);
        return;
    }
    let fm = mc.newSimpleForm()
        .setTitle(tr(admin, "pm.puppet.title", { name: targetPlayer.realName }))
        .addButton(tr(admin, "pm.target.btn.talk"))
        .addButton(tr(admin, "pm.target.btn.cmd"))
        .addButton(tr(admin, "general.back"));
    admin.sendForm(fm, (pl, id) => {
        if (id == null || id === 2) {
            if (onBack) onBack(pl);
            return;
        }
        if (id === 0) {
            let fm1 = mc.newCustomForm().setTitle(tr(pl, "pm.talk.title")).addInput(tr(pl, "pm.talk.input"), "");
            pl.sendForm(fm1, (pl2, data) => {
                let t = mc.getPlayer(targetXuid);
                if (!t) { pl2.tell(PREFIX + tr(pl2, "pm.err.offline")); if (onBack) onBack(pl2); return; }
                if (data && (data[0] || "") !== "") {
                    t.talkAs(data[0]);
                    csvLog("PM_TalkAs", pl2.realName, `${t.realName}: ${data[0]}`);
                }
                sendPMPuppetMenu(pl2, targetXuid, onBack);
            });
        } else if (id === 1) {
            let fm2 = mc.newCustomForm().setTitle(tr(pl, "pm.cmd.title")).addInput(tr(pl, "pm.cmd.input"), "");
            pl.sendForm(fm2, (pl2, data) => {
                let t = mc.getPlayer(targetXuid);
                if (!t) { pl2.tell(PREFIX + tr(pl2, "pm.err.offline")); if (onBack) onBack(pl2); return; }
                if (data && (data[0] || "") !== "") {
                    let runStr = data[0].startsWith("/") ? data[0].substring(1) : data[0];
                    t.runcmd(runStr);
                    csvLog("PM_CmdAs", pl2.realName, `${t.realName}: /${runStr}`);
                }
                sendPMPuppetMenu(pl2, targetXuid, onBack);
            });
        }
    });
}

function sendPMHomesMenu(admin, targetXuid, targetName, onBack) {
    let homes = homeDb.get(targetXuid) || {};
    let names = Object.keys(homes);
    if (names.length === 0) {
        admin.tell(PREFIX + tr(admin, "pm.homes.empty"));
        if (onBack) onBack(admin);
        return;
    }
    let pubHomes = getPubHomes();
    sendPagedSimpleForm(admin, {
        title: tr(admin, "pm.homes.title", { name: targetName }),
        items: names,
        pageSize: 15,
        renderItem: (homeName, _i, pl) => {
            let h = homes[homeName];
            let pubTag = pubHomes[targetXuid + "_" + homeName] ? tr(pl, "pm.homes.pub_tag") : "";
            return tr(pl, "pm.homes.btn", {
                homeName: homeName,
                pubTag: pubTag,
                dim: getDimName(pl, h.dimid),
                x: Math.floor(h.x),
                y: Math.floor(h.y),
                z: Math.floor(h.z)
            });
        },
        onSelect: (pl, homeName) => {
            let liveHomes = homeDb.get(targetXuid) || {};
            let h = liveHomes[homeName];
            if (!h) {
                pl.tell(PREFIX + tr(pl, "home.not_found", { name: homeName }));
                sendPMHomesMenu(pl, targetXuid, targetName, onBack);
                return;
            }
            let livePub = getPubHomes();
            let pubRec = livePub[targetXuid + "_" + homeName];
            let pubStr = pubRec ? (tr(pl, "pm.homes.pub_tag").trim() + " (" + fmtTime(pubRec.expireTime) + ")") : tr(pl, "general.none");
            let fm = mc.newSimpleForm()
                .setTitle(tr(pl, "pm.homes.detail_title", { name: targetName, home: homeName }))
                .setContent(tr(pl, "pm.homes.detail_desc", {
                    dim: getDimName(pl, h.dimid),
                    x: Math.floor(h.x),
                    y: Math.floor(h.y),
                    z: Math.floor(h.z),
                    pub: pubStr
                }))
                .addButton(tr(pl, "pm.homes.btn.tp"))
                .addButton(tr(pl, "pm.homes.btn.del"))
                .addButton(tr(pl, "general.back"));
            pl.sendForm(fm, (pl2, id2) => {
                if (id2 === 0) {
                    pl2.teleport(h.x, h.y, h.z, h.dimid);
                    pl2.tell(PREFIX + tr(pl2, "pm.homes.tp_ok", { name: targetName, home: homeName }));
                    csvLog("PM_HomeTp", pl2.realName, `Teleported to ${targetName}'s home ${homeName}`);
                    sendPMHomesMenu(pl2, targetXuid, targetName, onBack);
                } else if (id2 === 1) {
                    sendConfirmForm(
                        pl2,
                        tr(pl2, "pm.homes.del_confirm_title"),
                        tr(pl2, "pm.homes.del_confirm_desc", { name: targetName, home: homeName }),
                        (pl3) => {
                            let curHomes = homeDb.get(targetXuid) || {};
                            delete curHomes[homeName];
                            homeDb.set(targetXuid, curHomes);
                            let curPub = getPubHomes();
                            if (curPub[targetXuid + "_" + homeName]) {
                                delete curPub[targetXuid + "_" + homeName];
                                savePubHomes(curPub);
                            }
                            pl3.tell(PREFIX + tr(pl3, "pm.homes.del_ok", { name: targetName, home: homeName }));
                            csvLog("PM_HomeDel", pl3.realName, `Deleted ${targetName}'s home ${homeName}`);
                            sendPMHomesMenu(pl3, targetXuid, targetName, onBack);
                        },
                        (pl3) => sendPMHomesMenu(pl3, targetXuid, targetName, onBack)
                    );
                } else {
                    sendPMHomesMenu(pl2, targetXuid, targetName, onBack);
                }
            });
        },
        onBack: onBack || null
    });
}

function sendPMAltsMenu(admin, targetXuid, targetName, onBack) {
    let alts = PdbIndex.findAlts(targetXuid);
    let ipSet = new Set(alts.sameIp.map(e => e.xuid));
    let cidSet = new Set(alts.sameCid.map(e => e.xuid));
    let mergedMap = new Map();
    for (let e of alts.sameIp) mergedMap.set(e.xuid, e);
    for (let e of alts.sameCid) if (!mergedMap.has(e.xuid)) mergedMap.set(e.xuid, e);
    let altList = Array.from(mergedMap.values()).sort((a, b) => (b.lastOnlineTime || 0) - (a.lastOnlineTime || 0));

    let headerButtons = [];
    if (altList.length > 0) {
        headerButtons.push({
            text: tr(admin, "pm.alts.btn.ban_all", { count: altList.length }),
            onClick: (pl) => {
                let bfm = mc.newCustomForm().setTitle(tr(pl, "pm.alts.ban_all.title"))
                    .addLabel(tr(pl, "pm.alts.ban_all.label", { name: targetName, count: altList.length, total: altList.length + 1 }))
                    .addInput(tr(pl, "pm.ban.days"), tr(pl, "pm.off.ban.days_ph"))
                    .addInput(tr(pl, "pm.ban.reason"), "...", tr(pl, "ban.reason.default"));
                pl.sendForm(bfm, (pl2, data) => {
                    if (!data) { sendPMAltsMenu(pl2, targetXuid, targetName, onBack); return; }
                    let days = parseFloat(data[1]);
                    if (isNaN(days) || days <= 0) days = null;
                    let reason = (data[2] || "").trim() || tr(pl2, "ban.reason.default");
                    let allXuids = [targetXuid, ...altList.map(a => a.xuid)];
                    for (let ax of allXuids) {
                        processBan(pl2, ax, mc.getPlayer(ax), days, reason);
                    }
                    pl2.tell(PREFIX + tr(pl2, "pm.alts.ban_all.ok", { total: allXuids.length }));
                    sendPMAltsMenu(pl2, targetXuid, targetName, onBack);
                });
            }
        });
    }

    let banLookup = buildActiveBanLookup();
    sendPagedSimpleForm(admin, {
        title: tr(admin, "pm.alts.title", { name: targetName }),
        content: altList.length > 0
            ? tr(admin, "pm.alts.desc", { ipCount: alts.sameIp.length, cidCount: alts.sameCid.length })
            : tr(admin, "pm.alts.empty"),
        items: altList,
        pageSize: 12,
        headerButtons: headerButtons,
        renderItem: (e, _i, pl) => {
            let matchTypes = [];
            if (ipSet.has(e.xuid)) matchTypes.push(tr(pl, "pm.alts.match_ip"));
            if (cidSet.has(e.xuid)) matchTypes.push(tr(pl, "pm.alts.match_cid"));
            let tags = [mc.getPlayer(e.xuid) ? ("§a[" + tr(pl, "general.online") + "]§r") : ("§7[" + tr(pl, "general.offline") + "]§r")];
            if (banLookup.find(e.xuid, e.name)) tags.push("§c[" + tr(pl, "general.banned") + "]§r");
            return tr(pl, "pm.alts.item", {
                name: e.name || e.xuid,
                matchType: matchTypes.join("+"),
                tags: tags.join(""),
                xuid: e.xuid,
                last: fmtTime(e.lastOnlineTime)
            });
        },
        onSelect: (pl, e) => {
            let online = mc.getPlayer(e.xuid);
            if (online) {
                sendPMTargetMenu(pl, e.xuid, (pl2) => sendPMAltsMenu(pl2, targetXuid, targetName, onBack));
            } else {
                sendPMStatusMenuForOffline(pl, e.xuid, pdbGet(e.xuid), (pl2) => sendPMAltsMenu(pl2, targetXuid, targetName, onBack));
            }
        },
        onBack: onBack || null
    });
}

function sendPMNotesMenu(admin, targetXuid, targetName, onBack) {
    let pData = pdbGet(targetXuid);
    if (!pData) {
        admin.tell(PREFIX + tr(admin, "pdb.info.not_found", { target: targetName }));
        if (onBack) onBack(admin);
        return;
    }
    let notes = Array.isArray(pData.notes) ? pData.notes : [];
    sendPagedSimpleForm(admin, {
        title: tr(admin, "pm.notes.title", { name: targetName }),
        content: notes.length > 0 ? tr(admin, "pm.notes.desc", { count: notes.length }) : tr(admin, "pm.notes.empty"),
        items: notes.map((n, idx) => ({ note: n, idx: idx })),
        pageSize: 12,
        headerButtons: [
            {
                text: tr(admin, "pm.notes.btn.add"),
                onClick: (pl) => {
                    let fm = mc.newCustomForm().setTitle(tr(pl, "pm.notes.add.title"))
                        .addInput(tr(pl, "pm.notes.add.input"), "", "");
                    pl.sendForm(fm, (pl2, data) => {
                        if (!data) { sendPMNotesMenu(pl2, targetXuid, targetName, onBack); return; }
                        let txt = String(data[0] || "").trim();
                        if (!txt || txt.length > 200) {
                            pl2.tell(PREFIX + tr(pl2, "pm.notes.add.err"));
                            sendPMNotesMenu(pl2, targetXuid, targetName, onBack);
                            return;
                        }
                        let freshData = pdbGet(targetXuid);
                        if (freshData) {
                            if (!Array.isArray(freshData.notes)) freshData.notes = [];
                            freshData.notes.unshift({ time: fmtTime(Date.now()), operator: pl2.realName, text: txt });
                            pdbSet(targetXuid, freshData);
                            csvLog("PM_NoteAdd", pl2.realName, `Added note to ${targetName}: ${txt}`);
                            pl2.tell(PREFIX + tr(pl2, "pm.notes.add.ok"));
                        }
                        sendPMNotesMenu(pl2, targetXuid, targetName, onBack);
                    });
                }
            }
        ],
        renderItem: (entry) => `${entry.note.text}\n${entry.note.time} · ${entry.note.operator}`,
        onSelect: (pl, entry) => {
            sendConfirmForm(
                pl,
                tr(pl, "pm.notes.del_confirm_title"),
                tr(pl, "pm.notes.del_confirm_desc", { time: entry.note.time, op: entry.note.operator, text: entry.note.text }),
                (pl2) => {
                    let freshData = pdbGet(targetXuid);
                    if (freshData && Array.isArray(freshData.notes) && entry.idx >= 0 && entry.idx < freshData.notes.length) {
                        let removed = freshData.notes.splice(entry.idx, 1)[0];
                        pdbSet(targetXuid, freshData);
                        csvLog("PM_NoteDel", pl2.realName, `Deleted note from ${targetName}: ${removed ? removed.text : ""}`);
                        pl2.tell(PREFIX + tr(pl2, "pm.notes.del_ok"));
                    }
                    sendPMNotesMenu(pl2, targetXuid, targetName, onBack);
                },
                (pl2) => sendPMNotesMenu(pl2, targetXuid, targetName, onBack)
            );
        },
        onBack: onBack || null
    });
}

function sendPMBanHistoryMenu(admin, targetXuid, targetName, onBack) {
    let pData = pdbGet(targetXuid);
    let hist = (pData && Array.isArray(pData.banHistory)) ? pData.banHistory : [];
    sendPagedSimpleForm(admin, {
        title: tr(admin, "pm.off.ban_hist.title", { name: targetName }),
        content: hist.length === 0 ? tr(admin, "pm.off.ban_hist.empty") : "",
        items: hist,
        pageSize: 12,
        renderItem: (h, _i, pl) => tr(pl, "pm.off.ban_hist.item", {
            action: h.action,
            time: h.time,
            op: h.operator,
            duration: h.days ? tr(pl, "general.days", { days: h.days }) : tr(pl, "general.permanent"),
            reason: h.reason || tr(pl, "general.none")
        }),
        onSelect: (pl) => sendPMBanHistoryMenu(pl, targetXuid, targetName, onBack),
        onBack: onBack || null
    });
}

function sendPMTargetMenu(admin, targetXuid, onBack) {
    let targetPlayer = mc.getPlayer(targetXuid);
    if (!targetPlayer || targetPlayer.isSimulatedPlayer()) {
        admin.tell(PREFIX + tr(admin, "pm.err.offline"));
        if (onBack) onBack(admin);
        return;
    }

    let targetName = targetPlayer.realName;
    let dv = targetPlayer.getDevice();
    let homesCount = Object.keys(homeDb.get(targetXuid) || {}).length;
    let idxEntry = PdbIndex.get(targetXuid);
    let notesCount = idxEntry ? idxEntry.notesCount : 0;
    let activeBan = findActiveBanByXuidOrName(targetXuid, targetName);
    let banLine = activeBan ? tr(admin, "pm.target.ban_line", { reason: activeBan.reason || tr(admin, "general.none") }) : "";

    let desc = tr(admin, "pm.target.desc_v2", {
        gm: getGameModeName(admin, targetPlayer.gameMode),
        hp: targetPlayer.health,
        maxHp: targetPlayer.maxHealth,
        dim: getDimName(admin, targetPlayer.pos.dimid),
        x: Math.floor(targetPlayer.pos.x),
        y: Math.floor(targetPlayer.pos.y),
        z: Math.floor(targetPlayer.pos.z),
        ping: dv ? dv.avgPing : "-",
        loss: dv ? Number(dv.avgPacketLoss || 0).toFixed(1) : "0.0",
        bal: Eco.get(targetPlayer),
        homes: homesCount,
        notes: notesCount,
        banLine: banLine
    });

    let pdbEnabled = !!(config.get("playerDatabase") && config.get("playerDatabase").enabled);
    let fm = mc.newSimpleForm().setTitle(tr(admin, "pm.target.title", { name: targetName })).setContent(desc);
    let actions = [];
    let addAct = (key, label) => {
        fm.addButton(label);
        actions.push(key);
    };
    addAct("look", tr(admin, "pm.target.btn.look"));
    addAct("tp", tr(admin, "pm.target.btn.tp"));
    addAct("status", tr(admin, "pm.target.btn.status"));
    addAct("gm_heal", tr(admin, "pm.target.btn.gm_heal"));
    addAct("money", tr(admin, "pm.target.btn.money"));
    addAct("homes", tr(admin, "pm.target.btn.homes", { count: homesCount }));
    if (pdbEnabled) {
        addAct("alts", tr(admin, "pm.target.btn.alts"));
        addAct("notes", tr(admin, "pm.target.btn.notes", { count: notesCount }));
    }
    addAct("puppet", tr(admin, "pm.target.btn.puppet"));
    addAct("kick", tr(admin, "pm.target.btn.kick"));
    addAct("ban", tr(admin, "pm.target.btn.ban"));
    addAct("crash", tr(admin, "pm.target.btn.crash"));
    if (onBack) addAct("back", tr(admin, "general.back"));

    admin.sendForm(fm, (pl, id) => {
        if (id == null) return;
        let act = actions[id];
        if (!act) return;
        if (act === "back") {
            if (onBack) onBack(pl);
            return;
        }

        let freshTarget = mc.getPlayer(targetXuid);
        if (!freshTarget && act !== "ban" && act !== "homes" && act !== "alts" && act !== "notes") {
            pl.tell(PREFIX + tr(pl, "pm.err.offline"));
            if (onBack) onBack(pl);
            return;
        }

        let reopen = (pl2) => sendPMTargetMenu(pl2, targetXuid, onBack);
        switch (act) {
            case "look":
                enterSpectate(pl, freshTarget);
                break;
            case "tp":
                sendPMTeleportMenu(pl, targetXuid, reopen);
                break;
            case "status":
                sendPMStatusMenu(pl, targetXuid, reopen);
                break;
            case "gm_heal":
                sendPMGameModeMenu(pl, targetXuid, reopen);
                break;
            case "money": {
                let fmMoney = mc.newCustomForm().setTitle(tr(pl, "pm.money.title"))
                    .addLabel(tr(pl, "pm.money.desc", { name: freshTarget.realName, bal: Eco.get(freshTarget) }))
                    .addInput(tr(pl, "pm.money.input"), "0")
                    .addInput(tr(pl, "pm.money.note"), "", tr(pl, "pm.money.note_def"));
                pl.sendForm(fmMoney, (pl2, data) => {
                    let t = mc.getPlayer(targetXuid);
                    if (!t) { pl2.tell(PREFIX + tr(pl2, "pm.err.offline")); reopen(pl2); return; }
                    if (data) {
                        let amt = parseInt(data[1], 10);
                        let note = (data[2] || "").trim() || tr(pl2, "pm.money.note_def");
                        if (!isNaN(amt) && amt !== 0) {
                            let current = Eco.get(t);
                            Eco.set(t, current + amt);
                            pl2.tell(PREFIX + tr(pl2, "pm.money.success"));
                            csvLog("PM_Money", pl2.realName, `Adjusted ${t.realName} by ${amt} (Note: ${note})`);
                        }
                    }
                    reopen(pl2);
                });
                break;
            }
            case "homes":
                sendPMHomesMenu(pl, targetXuid, freshTarget ? freshTarget.realName : targetName, reopen);
                break;
            case "alts":
                sendPMAltsMenu(pl, targetXuid, freshTarget ? freshTarget.realName : targetName, reopen);
                break;
            case "notes":
                sendPMNotesMenu(pl, targetXuid, freshTarget ? freshTarget.realName : targetName, reopen);
                break;
            case "puppet":
                sendPMPuppetMenu(pl, targetXuid, reopen);
                break;
            case "kick": {
                let fmKick = mc.newCustomForm().setTitle(tr(pl, "pm.kick.title"))
                    .addInput(tr(pl, "pm.kick.input"), "", tr(pl, "pm.kick.def"));
                pl.sendForm(fmKick, (pl2, data) => {
                    if (!data) { reopen(pl2); return; }
                    let reason = (data[0] || "").trim() || tr(pl2, "pm.kick.fallback");
                    sendConfirmForm(
                        pl2,
                        tr(pl2, "pm.kick.confirm_title"),
                        tr(pl2, "pm.kick.confirm_desc", { name: targetName, reason: reason }),
                        (pl3) => {
                            let t = mc.getPlayer(targetXuid);
                            if (!t) { pl3.tell(PREFIX + tr(pl3, "pm.err.offline")); if (onBack) onBack(pl3); return; }
                            let tName = t.realName;
                            t.kick(reason);
                            pl3.tell(PREFIX + tr(pl3, "pm.success.kick", { name: tName }));
                            csvLog("PM_Kick", pl3.realName, `Kicked ${tName}: ${reason}`);
                            if (onBack) onBack(pl3);
                        },
                        reopen
                    );
                });
                break;
            }
            case "ban":
                sendBanFormForTarget(pl, targetXuid, reopen);
                break;
            case "crash":
                sendConfirmForm(
                    pl,
                    tr(pl, "pm.crash.confirm_title"),
                    tr(pl, "pm.crash.confirm_desc", { name: freshTarget.realName }),
                    (pl2) => {
                        let t = mc.getPlayer(targetXuid);
                        if (!t) { pl2.tell(PREFIX + tr(pl2, "pm.err.offline")); if (onBack) onBack(pl2); return; }
                        t.crash();
                        pl2.tell(PREFIX + tr(pl2, "pm.success.crash"));
                        csvLog("PM_Crash", pl2.realName, `Crashed ${t.realName}`);
                        if (onBack) onBack(pl2);
                    },
                    reopen
                );
                break;
        }
    });
}

function sendBanFormForTarget(admin, targetXuid, onBack) {
    let targetPlayer = mc.getPlayer(targetXuid);
    let idxEntry = PdbIndex.get(targetXuid);
    let targetName = targetPlayer ? targetPlayer.realName : (idxEntry ? idxEntry.name : targetXuid);

    let fm = mc.newCustomForm().setTitle(tr(admin, "pm.ban.title"))
        .addLabel(tr(admin, "pm.ban.label", { name: targetName, xuid: targetXuid }))
        .addInput(tr(admin, "pm.ban.days"), tr(admin, "pm.off.ban.days_ph"))
        .addInput(tr(admin, "pm.ban.reason"), "...", tr(admin, "ban.reason.default"));

    admin.sendForm(fm, (pl, data) => {
        if (!data) {
            if (onBack) onBack(pl);
            return;
        }
        let days = parseFloat(data[1]);
        if (isNaN(days) || days <= 0) days = null;
        let reason = (data[2] || "").trim() || tr(pl, "ban.reason.default");

        let freshTarget = mc.getPlayer(targetXuid);
        processBan(pl, targetXuid, freshTarget, days, reason);
        if (onBack) onBack(pl);
    });
}

function sendPMStatusMenu(admin, targetXuid, onBack) {
    let targetPlayer = mc.getPlayer(targetXuid);
    if (!targetPlayer) {
        admin.tell(PREFIX + tr(admin, "pm.err.offline"));
        if (onBack) onBack(admin);
        return;
    }

    let dv = targetPlayer.getDevice();
    let ip = getPureIp(dv ? dv.ip : targetPlayer.ip);
    let cid = dv ? dv.clientId : tr(admin, "general.unknown");
    let os = dv ? dv.os : tr(admin, "general.unknown");

    let pData = (config.get("playerDatabase") && config.get("playerDatabase").enabled) ? pdbGet(targetXuid) : null;
    let onlineTime = pData ? (pData.OnlineTime || 0).toFixed(2) : "0.00";
    let regStr = (pData && pData.firstJoinTime) ? fmtTime(pData.firstJoinTime) : tr(admin, "general.unknown");
    let logins = pData ? (pData.loginCount || 0) : 0;

    let info = tr(admin, "pm.status.info_v2", {
        name: targetPlayer.realName,
        xuid: targetPlayer.xuid,
        uuid: targetPlayer.uuid,
        ip: ip,
        os: os,
        cid: cid,
        ping: dv ? dv.avgPing : "-",
        loss: dv ? Number(dv.avgPacketLoss || 0).toFixed(1) : "0.0",
        gm: getGameModeName(admin, targetPlayer.gameMode),
        hp: targetPlayer.health,
        maxHp: targetPlayer.maxHealth,
        dim: getDimName(admin, targetPlayer.pos.dimid),
        x: Math.floor(targetPlayer.pos.x),
        y: Math.floor(targetPlayer.pos.y),
        z: Math.floor(targetPlayer.pos.z),
        bal: Eco.get(targetPlayer),
        time: onlineTime,
        reg: regStr,
        logins: logins
    });

    let countNonEmpty = (ct) => {
        if (!ct) return 0;
        let c = 0;
        let items = ct.getAllItems();
        for (let it of items) if (it && !it.isNull()) c++;
        return c;
    };
    let offHand = targetPlayer.getOffHand();
    let offText = (offHand && !offHand.isNull()) ? `${offHand.name} x${offHand.count}` : tr(admin, "general.none");

    let fm = mc.newSimpleForm().setTitle(tr(admin, "pm.status.title", { name: targetPlayer.realName })).setContent(info)
        .addButton(tr(admin, "pm.status.btn.inv", { count: countNonEmpty(targetPlayer.getInventory()) }))
        .addButton(tr(admin, "pm.status.btn.armor", { count: countNonEmpty(targetPlayer.getArmor()) }))
        .addButton(tr(admin, "pm.status.btn.offhand", { item: offText }))
        .addButton(tr(admin, "pm.status.btn.ender", { count: countNonEmpty(targetPlayer.getEnderChest()) }));
    if (onBack) fm.addButton(tr(admin, "general.back"));

    let types = ["inv", "armor", "offhand", "ender"];
    admin.sendForm(fm, (pl, id) => {
        if (id == null) return;
        if (onBack && id === 4) {
            onBack(pl);
            return;
        }
        if (id >= 0 && id <= 3) {
            sendPMContainerMenu(pl, targetXuid, types[id], (pl2) => sendPMStatusMenu(pl2, targetXuid, onBack));
        }
    });
}

function getPMContainerObj(player, containerType) {
    if (containerType === "inv") return player.getInventory();
    if (containerType === "armor") return player.getArmor();
    if (containerType === "ender") return player.getEnderChest();
    return null;
}

function sendPMContainerMenu(admin, targetXuid, containerType, onBack) {
    let targetPlayer = mc.getPlayer(targetXuid);
    if (!targetPlayer) {
        admin.tell(PREFIX + tr(admin, "pm.err.offline"));
        if (onBack) onBack(admin);
        return;
    }

    if (containerType === "offhand") {
        let offItem = targetPlayer.getOffHand();
        if (!offItem || offItem.isNull()) {
            admin.tell(PREFIX + tr(admin, "pm.container.empty"));
            if (onBack) onBack(admin);
            return;
        }
        sendPMItemNbtForm(admin, targetXuid, "offhand", 0, onBack);
        return;
    }

    let ct = getPMContainerObj(targetPlayer, containerType);
    let slotItems = [];
    if (ct) {
        let items = ct.getAllItems();
        for (let i = 0; i < items.length; i++) {
            let it = items[i];
            if (it && !it.isNull()) {
                slotItems.push({ slot: i, name: it.name, count: it.count });
            }
        }
    }
    if (slotItems.length === 0) {
        admin.tell(PREFIX + tr(admin, "pm.container.empty"));
        if (onBack) onBack(admin);
        return;
    }

    let label = tr(admin, "pm.container.label." + containerType);
    sendPagedSimpleForm(admin, {
        title: tr(admin, "pm.container.title", { name: targetPlayer.realName, label: label }),
        items: slotItems,
        pageSize: 15,
        renderItem: (it, _i, pl) => `${it.name}\n${tr(pl, "pm.status.item", { count: it.count, slot: it.slot })}`,
        onSelect: (pl, it) => sendPMItemNbtForm(pl, targetXuid, containerType, it.slot, (pl2) => sendPMContainerMenu(pl2, targetXuid, containerType, onBack)),
        onBack: onBack || null
    });
}

function sendPMItemNbtForm(admin, targetXuid, containerType, slotIdx, onBack) {
    let freshTarget = mc.getPlayer(targetXuid);
    if (!freshTarget) {
        admin.tell(PREFIX + tr(admin, "pm.err.offline"));
        if (onBack) onBack(admin);
        return;
    }

    let clickedItem = (containerType === "offhand")
        ? freshTarget.getOffHand()
        : getPMContainerObj(freshTarget, containerType).getItem(slotIdx);

    if (!clickedItem || clickedItem.isNull()) {
        admin.tell(PREFIX + tr(admin, "pm.status.item.empty"));
        if (onBack) onBack(admin);
        return;
    }

    let nbt = clickedItem.getNbt();
    let nbtStr = nbt ? nbt.toString(4) : tr(admin, "pm.status.no_nbt");
    let isSuper = config.get("customCommands").superAdmins.includes(admin.xuid);
    let label = tr(admin, "pm.container.label." + containerType);
    let itemNameSnapshot = clickedItem.name;
    let itemCountSnapshot = clickedItem.count;

    let nbtFm = mc.newSimpleForm()
        .setTitle(tr(admin, "pm.status.nbt_title", { slot: slotIdx }))
        .setContent(tr(admin, "pm.status.nbt_info", { name: clickedItem.name, count: clickedItem.count, type: clickedItem.type, nbt: nbtStr }))
        .addButton(tr(admin, "pm.status.btn.back"));

    let actions = ["back"];
    if (isSuper) {
        nbtFm.addButton(tr(admin, "pm.status.btn.copy"));
        actions.push("copy");
    }
    nbtFm.addButton(tr(admin, "pm.status.btn.remove"));
    actions.push("remove");

    admin.sendForm(nbtFm, (pl, id) => {
        if (id == null || actions[id] === "back") {
            if (onBack) onBack(pl);
            return;
        }
        let act = actions[id];
        let curTarget = mc.getPlayer(targetXuid);
        if (!curTarget) {
            pl.tell(PREFIX + tr(pl, "pm.err.offline"));
            if (onBack) onBack(pl);
            return;
        }

        if (act === "copy") {
            let curItem = (containerType === "offhand")
                ? curTarget.getOffHand()
                : getPMContainerObj(curTarget, containerType).getItem(slotIdx);
            if (curItem && !curItem.isNull()) {
                let cloneItem = curItem.clone();
                let adminInv = pl.getInventory();
                if (adminInv && adminInv.hasRoomFor(cloneItem)) {
                    adminInv.addItemToFirstEmptySlot(cloneItem);
                    pl.refreshItems();
                    pl.tell(PREFIX + tr(pl, "pm.status.copy.success"));
                    csvLog("PM_CopyItem", pl.realName, `Copied ${curItem.type} x${curItem.count} from ${curTarget.realName}`);
                } else {
                    pl.tell(PREFIX + tr(pl, "pm.status.copy.fail"));
                }
            } else {
                pl.tell(PREFIX + tr(pl, "pm.status.item.empty"));
            }
            if (onBack) onBack(pl);
        } else if (act === "remove") {
            sendConfirmForm(
                pl,
                tr(pl, "pm.status.remove.confirm_title"),
                tr(pl, "pm.status.remove.confirm_desc", {
                    name: curTarget.realName,
                    label: label,
                    slot: slotIdx,
                    item: itemNameSnapshot,
                    count: itemCountSnapshot
                }),
                (pl2) => {
                    let t = mc.getPlayer(targetXuid);
                    if (!t) { pl2.tell(PREFIX + tr(pl2, "pm.err.offline")); if (onBack) onBack(pl2); return; }
                    let ok = false;
                    let removedType = "";
                    let removedCount = 0;
                    if (containerType === "offhand") {
                        let it = t.getOffHand();
                        if (it && !it.isNull()) {
                            removedType = it.type;
                            removedCount = it.count;
                            ok = it.setNull();
                        }
                    } else {
                        let ct = getPMContainerObj(t, containerType);
                        let it = ct.getItem(slotIdx);
                        if (it && !it.isNull()) {
                            removedType = it.type;
                            removedCount = it.count;
                            ok = ct.removeItem(slotIdx, it.count);
                        }
                    }
                    if (ok) {
                        t.refreshItems();
                        pl2.tell(PREFIX + tr(pl2, "pm.status.remove.ok"));
                        csvLog("PM_RemoveItem", pl2.realName, `Removed ${removedType} x${removedCount} from ${t.realName} (${containerType}:${slotIdx})`);
                    } else {
                        pl2.tell(PREFIX + tr(pl2, "pm.status.remove.fail"));
                    }
                    if (onBack) onBack(pl2);
                },
                (pl2) => sendPMItemNbtForm(pl2, targetXuid, containerType, slotIdx, onBack)
            );
        }
    });
}

function isPdbQueryLengthValid(queryStr, minLen) {
    if (!queryStr) return false;
    if (queryStr.length >= minLen || /^\d{16}$/.test(queryStr)) return true;
    return queryStr.length >= 2
        && (queryStr.includes(".") || queryStr.includes(":"))
        && /^[0-9a-fA-F.:]+$/.test(queryStr)
        && /[0-9a-fA-F]/.test(queryStr);
}

function registerPlayerDatabaseCommand() {
    let cmd = mc.newCommand("playerdatabase", "Player Database System", PermType.GameMasters);
    cmd.setAlias("pdb");
    cmd.setEnum("UE_PDBAction", ["refresh", "export", "query", "info"]);
    cmd.optional("action", ParamType.Enum, "UE_PDBAction", "UE_PDBAction", 1);
    cmd.optional("param", ParamType.String);
    cmd.overload([]);
    cmd.overload(["action"]);
    cmd.overload(["action", "param"]);

    cmd.setCallback((cmd, origin, out, results) => {
        let action = results.action;
        let pl = origin.player;

        if (!action) {
            if (pl) {
                sendPDBMenu(pl);
            } else {
                let regData = JSON.parse(regDb.read() || '{"total":0,"records":{}}');
                let todayStr = Util.getTodayStr();
                let todayCount = 0;
                for (let x in (regData.records || {})) {
                    if (regData.records[x].date === todayStr) todayCount++;
                }
                let cutoff = Date.now() - 7 * 86400000;
                let active7 = 0;
                for (let e of PdbIndex.entries.values()) {
                    if ((e.lastOnlineTime || 0) >= cutoff) active7++;
                }
                let onlineCount = mc.getOnlinePlayers().filter(p => !p.isSimulatedPlayer()).length;
                out.success(tr(null, "pdb.console.stats", {
                    total: PdbIndex.entries.size,
                    today: todayCount,
                    active7: active7,
                    online: onlineCount
                }));
            }
            return;
        }

        if (action === "refresh") {
            let regData = JSON.parse(regDb.read() || '{"total":0,"records":{}}');
            let count = Object.keys(regData.records || {}).length;
            regData.total = count;
            regDb.write(JSON.stringify(regData, null, 4));
            PdbIndex.build();

            let msg = tr(pl, "pdb.refresh.success", { kv: PdbIndex.entries.size, reg: count });
            if (pl) {
                pl.tell(PREFIX + msg);
                sendPDBMenu(pl);
            } else {
                out.success(msg.replace(/§[0-9a-fk-or]/g, ""));
            }
        } else if (action === "export") {
            let keys = pdbKV.listKey();
            let exportObj = {};
            for (let k of keys) {
                let raw = pdbKV.get(k);
                if (raw) exportObj[k] = JSON.parse(raw);
            }
            let dir = DIR_PATH + "/export";
            if (!File.exists(dir)) File.mkdir(dir);
            let dateStr = Util.getTodayStr();
            let fp = dir + `/playerdatabase_manual_${dateStr}.json`;
            File.writeTo(fp, JSON.stringify(exportObj, null, 4));
            let msg = tr(pl, "pdb.export.success", { path: fp });
            if (pl) pl.tell(PREFIX + msg);
            else out.success(msg.replace(/§[0-9a-fk-or]/g, ""));
        } else if (action === "query") {
            let queryStr = (results.param || "").trim();
            if (!queryStr) {
                let msg = tr(pl, "pdb.query.usage");
                if (pl) pl.tell(PREFIX + msg);
                else out.error(msg.replace(/§[0-9a-fk-or]/g, ""));
                return;
            }
            let minLen = config.get("playerDatabase").queryMinLength || 3;
            if (!isPdbQueryLengthValid(queryStr, minLen)) {
                let msg = tr(pl, "pdb.query.short", { min: minLen });
                if (pl) pl.tell(PREFIX + msg);
                else out.error(msg.replace(/§[0-9a-fk-or]/g, ""));
                return;
            }
            let matches = PdbIndex.search(queryStr, "all").map(e => ({ xuid: e.xuid, data: e }));
            if (matches.length === 0) {
                let msg = tr(pl, "pdb.query.none");
                if (pl) pl.tell(PREFIX + msg);
                else out.error(msg.replace(/§[0-9a-fk-or]/g, ""));
            } else if (pl) {
                sendPdbQueryMatches(pl, matches, queryStr);
            } else {
                let lines = matches.slice(0, 20).map(m => tr(null, "pdb.console.query_row", {
                    name: m.data.name,
                    xuid: m.xuid,
                    play: (m.data.OnlineTime || 0).toFixed(1),
                    last: fmtTime(m.data.lastOnlineTime)
                }));
                out.success(tr(null, "pdb.console.query_header", { count: matches.length }) + "\n" + lines.join("\n"));
            }
        } else if (action === "info") {
            let targetStr = (results.param || "").trim();
            if (!targetStr) {
                let err = tr(pl, "pdb.info.usage");
                if (pl) pl.tell(PREFIX + err);
                else out.error(err);
                return;
            }
            let targetXuid = null;
            if (/^\d{16}$/.test(targetStr) && pdbGet(targetStr)) {
                targetXuid = targetStr;
            } else {
                let entry = PdbIndex.findExactName(targetStr);
                if (entry) targetXuid = entry.xuid;
                else {
                    let online = mc.getPlayer(targetStr);
                    if (online && !online.isSimulatedPlayer()) targetXuid = online.xuid;
                }
            }
            if (!targetXuid) {
                let msg = tr(pl, "pdb.info.not_found", { target: targetStr });
                if (pl) pl.tell(PREFIX + msg);
                else out.error(msg);
                return;
            }
            if (pl) {
                let online = mc.getPlayer(targetXuid);
                if (online) sendPMTargetMenu(pl, targetXuid);
                else sendPMStatusMenuForOffline(pl, targetXuid, pdbGet(targetXuid));
            } else {
                let pData = pdbGet(targetXuid);
                let online = mc.getPlayer(targetXuid);
                let bal = getPlayerBalanceByXuid(targetXuid, online);
                let activeBan = findActiveBanByXuidOrName(targetXuid, pData ? pData.name : targetStr);
                let alts = PdbIndex.findAlts(targetXuid);
                out.success(tr(null, "pdb.console.info", {
                    name: pData ? pData.name : targetStr,
                    xuid: targetXuid,
                    status: online ? tr(null, "general.online") : tr(null, "general.offline"),
                    ban: activeBan ? activeBan.reason : tr(null, "general.no"),
                    bal: bal === null ? tr(null, "general.unknown") : bal,
                    play: pData ? (pData.OnlineTime || 0).toFixed(2) : 0,
                    logins: pData ? (pData.loginCount || 0) : 0,
                    os: pData && pData.lastOs ? pData.lastOs : tr(null, "general.unknown"),
                    last: fmtTime(pData ? pData.lastOnlineTime : 0),
                    ipCount: alts.sameIp.length,
                    cidCount: alts.sameCid.length
                }));
            }
        }
    });
    cmd.setup();
}

function sendPDBSearchForm(admin, onBack) {
    let minLen = config.get("playerDatabase").queryMinLength || 3;
    let modes = ["all", "name", "xuid", "ip", "cid"];
    let fm = mc.newCustomForm().setTitle(tr(admin, "pdb.search.title"))
        .addDropdown(tr(admin, "pdb.search.mode"), [
            tr(admin, "pdb.search.mode.all"),
            tr(admin, "pdb.search.mode.name"),
            tr(admin, "pdb.search.mode.xuid"),
            tr(admin, "pdb.search.mode.ip"),
            tr(admin, "pdb.search.mode.cid")
        ], 0)
        .addInput(tr(admin, "pdb.search.input"), tr(admin, "pdb.search.ph", { min: minLen }), "");

    admin.sendForm(fm, (pl, data) => {
        if (!data) {
            if (onBack) onBack(pl);
            return;
        }
        let mode = modes[data[0]] || "all";
        let queryStr = String(data[1] || "").trim();
        if (!isPdbQueryLengthValid(queryStr, minLen)) {
            pl.tell(PREFIX + tr(pl, "pdb.query.short", { min: minLen }));
            if (onBack) onBack(pl);
            return;
        }
        let matches = PdbIndex.search(queryStr, mode).map(e => ({ xuid: e.xuid, data: e }));
        if (matches.length === 0) {
            pl.tell(PREFIX + tr(pl, "pdb.query.none"));
            if (onBack) onBack(pl);
            return;
        }
        sendPdbQueryMatches(pl, matches, queryStr, (pl2) => sendPDBSearchForm(pl2, onBack));
    });
}

function sendPDBListMenu(admin, listType, title, onBack) {
    let list = PdbIndex.getSorted(listType);
    if (list.length === 0) {
        admin.tell(PREFIX + tr(admin, "pdb.list.empty"));
        if (onBack) onBack(admin);
        return;
    }
    let banLookup = buildActiveBanLookup();
    sendPagedSimpleForm(admin, {
        title: title,
        items: list,
        pageSize: 15,
        renderItem: (e, _i, pl) => {
            let tags = [];
            tags.push(mc.getPlayer(e.xuid) ? ("§a[" + tr(pl, "general.online") + "]§r") : ("§7[" + tr(pl, "general.offline") + "]§r"));
            if (banLookup.find(e.xuid, e.name)) tags.push("§c[" + tr(pl, "general.banned") + "]§r");
            return tr(pl, "pdb.list.item_btn", {
                name: e.name || e.xuid,
                tags: tags.join(""),
                last: fmtTime(e.lastOnlineTime),
                play: (e.OnlineTime || 0).toFixed(1)
            });
        },
        onSelect: (pl, e) => {
            let online = mc.getPlayer(e.xuid);
            let backFn = (pl2) => sendPDBListMenu(pl2, listType, title, onBack);
            if (online) sendPMTargetMenu(pl, e.xuid, backFn);
            else sendPMStatusMenuForOffline(pl, e.xuid, pdbGet(e.xuid), backFn);
        },
        onBack: onBack || null
    });
}

function sendPDBMenu(admin, onBack) {
    let regData = JSON.parse(regDb.read() || '{"total":0,"records":{}}');
    let records = regData.records || {};
    let total = Math.max(regData.total || 0, PdbIndex.entries.size);
    let todayStr = Util.getTodayStr();
    let todayNew = 0;
    for (let x in records) {
        if (records[x].date === todayStr) todayNew++;
    }
    let cutoff = Date.now() - 7 * 86400000;
    let active7 = 0;
    for (let e of PdbIndex.entries.values()) {
        if ((e.lastOnlineTime || 0) >= cutoff) active7++;
    }
    let onlineCount = mc.getOnlinePlayers().filter(p => !p.isSimulatedPlayer()).length;

    let fm = mc.newSimpleForm()
        .setTitle(tr(admin, "pdb.info.title"))
        .setContent(tr(admin, "pdb.menu.desc", { total: total, today: todayNew, active7: active7, online: onlineCount }))
        .addButton(tr(admin, "pdb.menu.btn.search"))
        .addButton(tr(admin, "pdb.menu.btn.recent7"))
        .addButton(tr(admin, "pdb.menu.btn.last_online"))
        .addButton(tr(admin, "pdb.menu.btn.top_time"))
        .addButton(tr(admin, "pdb.menu.btn.noted"))
        .addButton(tr(admin, "pdb.menu.btn.refresh"))
        .addButton(tr(admin, "pdb.menu.btn.export"));
    if (onBack) fm.addButton(tr(admin, "general.back"));

    let reopen = (pl) => sendPDBMenu(pl, onBack);
    admin.sendForm(fm, (pl, id) => {
        if (id == null) return;
        if (onBack && id === 7) { onBack(pl); return; }
        switch (id) {
            case 0:
                sendPDBSearchForm(pl, reopen);
                break;
            case 1:
                sendPDBListMenu(pl, "recent7d", tr(pl, "pdb.list.recent7"), reopen);
                break;
            case 2:
                sendPDBListMenu(pl, "lastOnline", tr(pl, "pdb.list.last_online"), reopen);
                break;
            case 3:
                sendPDBListMenu(pl, "onlineTime", tr(pl, "pdb.list.top_time"), reopen);
                break;
            case 4:
                sendPDBListMenu(pl, "noted", tr(pl, "pdb.list.noted"), reopen);
                break;
            case 5: {
                let rData = JSON.parse(regDb.read() || '{"total":0,"records":{}}');
                let cnt = Object.keys(rData.records || {}).length;
                rData.total = cnt;
                regDb.write(JSON.stringify(rData, null, 4));
                PdbIndex.build();
                pl.tell(PREFIX + tr(pl, "pdb.refresh.success", { kv: PdbIndex.entries.size, reg: cnt }));
                reopen(pl);
                break;
            }
            case 6: {
                let keys = pdbKV.listKey();
                let exportObj = {};
                for (let k of keys) {
                    let raw = pdbKV.get(k);
                    if (raw) exportObj[k] = JSON.parse(raw);
                }
                let dir = DIR_PATH + "/export";
                if (!File.exists(dir)) File.mkdir(dir);
                let fp = dir + `/playerdatabase_manual_${Util.getTodayStr()}.json`;
                File.writeTo(fp, JSON.stringify(exportObj, null, 4));
                pl.tell(PREFIX + tr(pl, "pdb.export.success", { path: fp }));
                reopen(pl);
                break;
            }
        }
    });
}

function sendPdbQueryMatches(admin, matches, queryStr, onBack) {
    let banLookup = buildActiveBanLookup();
    sendPagedSimpleForm(admin, {
        title: tr(admin, "pdb.query.title", { query: queryStr }),
        content: tr(admin, "pdb.query.desc", { count: matches.length }),
        items: matches,
        pageSize: 15,
        renderItem: (m, _i, pl) => {
            let tags = [mc.getPlayer(m.xuid) ? ("§a[" + tr(pl, "general.online") + "]§r") : ("§7[" + tr(pl, "general.offline") + "]§r")];
            if (banLookup.find(m.xuid, m.data.name)) tags.push("§c[" + tr(pl, "general.banned") + "]§r");
            return tr(pl, "pdb.query.btn_v2", {
                name: m.data.name || m.xuid,
                tags: tags.join(""),
                xuid: m.xuid,
                last: fmtTime(m.data.lastOnlineTime),
                play: (m.data.OnlineTime || 0).toFixed(1)
            });
        },
        onSelect: (pl, m) => {
            let targetXuid = m.xuid;
            let targetPlayer = mc.getPlayer(targetXuid);
            let backFn = (pl2) => sendPdbQueryMatches(pl2, matches, queryStr, onBack);
            if (targetPlayer) {
                sendPMTargetMenu(pl, targetXuid, backFn);
            } else {
                sendPMStatusMenuForOffline(pl, targetXuid, pdbGet(targetXuid) || m.data, backFn);
            }
        },
        onBack: onBack || null
    });
}

function sendPMStatusMenuForOffline(admin, targetXuid, pDataArg, onBack) {
    let pData = pdbGet(targetXuid) || pDataArg;
    if (!pData) {
        admin.tell(PREFIX + tr(admin, "pdb.info.not_found", { target: targetXuid }));
        if (onBack) onBack(admin);
        return;
    }

    let targetName = pData.name || targetXuid;
    let ips = (pData.IPs || []).join(", ") || tr(admin, "general.none");
    let cids = (pData.clientIDs || []).join(", ") || tr(admin, "general.none");
    let history = (pData.historyname || []).join(", ") || tr(admin, "general.none");
    let lastOn = pData.lastOnlineTime ? fmtTime(pData.lastOnlineTime) : tr(admin, "general.unknown");
    let regAt = pData.firstJoinTime ? fmtTime(pData.firstJoinTime) : tr(admin, "general.unknown");
    let onlineTime = (pData.OnlineTime || 0).toFixed(2);
    let bal = getPlayerBalanceByXuid(targetXuid, null);
    let offDb = JSON.parse(offlineDb.read() || "{}");
    let pendingCount = Array.isArray(offDb[targetXuid]) ? offDb[targetXuid].length : 0;
    let activeBan = findActiveBanByXuidOrName(targetXuid, targetName);
    let banStatus = activeBan
        ? tr(admin, "pm.off.ban_status_active", {
            reason: activeBan.reason || tr(admin, "general.none"),
            expire: activeBan.expireTime ? fmtTime(activeBan.expireTime) : tr(admin, "general.permanent")
        })
        : tr(admin, "pm.off.ban_status_none");
    let notesCount = Array.isArray(pData.notes) ? pData.notes.length : 0;
    let banHistCount = Array.isArray(pData.banHistory) ? pData.banHistory.length : 0;

    let fm = mc.newSimpleForm()
        .setTitle(tr(admin, "pm.off.title", { name: targetName }))
        .setContent(tr(admin, "pm.off.info_v2", {
            name: targetName,
            history: history,
            xuid: targetXuid,
            reg: regAt,
            logins: pData.loginCount || 0,
            os: pData.lastOs || tr(admin, "general.unknown"),
            bal: bal === null ? tr(admin, "general.unknown") : bal,
            pending: pendingCount,
            ips: ips,
            cids: cids,
            time: onlineTime,
            last: lastOn,
            banStatus: banStatus,
            notes: notesCount,
            banHist: banHistCount
        }))
        .addButton(activeBan ? tr(admin, "pm.off.btn.ban_detail") : tr(admin, "pm.off.btn.ban"))
        .addButton(tr(admin, "pm.off.btn.money"))
        .addButton(tr(admin, "pm.target.btn.homes", { count: Object.keys(homeDb.get(targetXuid) || {}).length }))
        .addButton(tr(admin, "pm.target.btn.alts"))
        .addButton(tr(admin, "pm.target.btn.notes", { count: notesCount }))
        .addButton(tr(admin, "pm.off.btn.ban_hist", { count: banHistCount }));
    if (onBack) fm.addButton(tr(admin, "general.back"));

    let reopen = (pl) => sendPMStatusMenuForOffline(pl, targetXuid, pdbGet(targetXuid) || pData, onBack);
    admin.sendForm(fm, (pl, id) => {
        if (id == null) return;
        if (onBack && id === 6) {
            onBack(pl);
            return;
        }
        switch (id) {
            case 0:
                if (activeBan) {
                    sendBanDetailForm(pl, activeBan.id, reopen);
                } else {
                    let bfm = mc.newCustomForm().setTitle(tr(pl, "pm.off.ban.title"))
                        .addLabel(tr(pl, "pm.off.ban.label", { name: targetName, xuid: targetXuid }))
                        .addInput(tr(pl, "pm.off.ban.days"), tr(pl, "pm.off.ban.days_ph"))
                        .addInput(tr(pl, "pm.off.ban.reason"), "...", tr(pl, "ban.reason.default"));
                    pl.sendForm(bfm, (pl2, data) => {
                        if (!data) { reopen(pl2); return; }
                        let days = parseFloat(data[1]);
                        if (isNaN(days) || days <= 0) days = null;
                        let reason = (data[2] || "").trim() || tr(pl2, "ban.reason.default");
                        processBan(pl2, targetXuid, null, days, reason);
                        reopen(pl2);
                    });
                }
                break;
            case 1: {
                let mfm = mc.newCustomForm().setTitle(tr(pl, "pm.off.money.title"))
                    .addLabel(tr(pl, "pm.off.money.desc", { name: targetName, bal: bal === null ? tr(pl, "general.unknown") : bal }))
                    .addInput(tr(pl, "pm.off.money.input"), "0")
                    .addInput(tr(pl, "pm.off.money.note_input"), "", tr(pl, "pm.off.money.note"));
                pl.sendForm(mfm, (pl2, data) => {
                    if (data) {
                        let amt = parseInt(data[1], 10);
                        let note = (data[2] || "").trim() || tr(pl2, "pm.off.money.note");
                        if (!isNaN(amt) && amt !== 0) {
                            let ecoType = config.get("economy").type;
                            if (ecoType === "llmoney") {
                                let current = money.get(targetXuid);
                                money.set(targetXuid, current + amt);
                                pl2.tell(PREFIX + tr(pl2, "pm.off.money.success_ll"));
                            } else {
                                let curOff = JSON.parse(offlineDb.read() || "{}");
                                if (!curOff[targetXuid]) curOff[targetXuid] = [];
                                curOff[targetXuid].push({
                                    senderName: pl2.realName,
                                    senderXuid: pl2.xuid,
                                    amount: amt,
                                    time: system.getTimeStr(),
                                    note: note
                                });
                                offlineDb.write(JSON.stringify(curOff, null, 4));
                                pl2.tell(PREFIX + tr(pl2, "pm.off.money.success_sb"));
                            }
                            csvLog("OfflineMoneyAdmin", pl2.realName, `Adjusted offline money for ${targetName} by ${amt} (Note: ${note})`);
                        }
                    }
                    reopen(pl2);
                });
                break;
            }
            case 2:
                sendPMHomesMenu(pl, targetXuid, targetName, reopen);
                break;
            case 3:
                sendPMAltsMenu(pl, targetXuid, targetName, reopen);
                break;
            case 4:
                sendPMNotesMenu(pl, targetXuid, targetName, reopen);
                break;
            case 5:
                sendPMBanHistoryMenu(pl, targetXuid, targetName, reopen);
                break;
        }
    });
}

function pushOfflineNotify(xuid, senderIdentity, msg) {
    let offDb = JSON.parse(offlineDb.read() || "{}");
    if (!offDb[xuid]) offDb[xuid] = [];
    offDb[xuid].push({
        senderName: senderIdentity,
        senderXuid: "API",
        amount: 0,
        time: system.getTimeStr(),
        note: msg
    });
    offlineDb.write(JSON.stringify(offDb, null, 4));
}

ll.export(() => {
    if (!config.get("tps") || !config.get("tps").enabled) return null;
    return parseFloat(getAvgTps(60));
}, "UEssential", "getTps1Min");

ll.export(() => {
    if (!config.get("tps") || !config.get("tps").enabled) return null;
    return parseFloat(getAvgTps(1));
}, "UEssential", "getTpsInstant");

ll.export((xuid) => {
    if (!config.get("playerDatabase") || !config.get("playerDatabase").enabled) return null;
    if (!xuid || typeof xuid !== "string") return null;
    let pData = pdbGet(xuid);
    return pData ? (pData.OnlineTime || 0) : 0;
}, "UEssential", "getOnlineTime");

ll.export((xuid, name, ip, clientId) => {
    if (!config.get("ban") || !config.get("ban").enabled) return null;
    let pureIp = getPureIp(ip);
    return checkLocalBan(xuid, name, pureIp, clientId).banned;
}, "UEssential", "isBanned");

ll.export((queryStr) => {
    let pDbCfg = config.get("playerDatabase");
    if (!pDbCfg || !pDbCfg.enabled) return null;
    if (typeof queryStr !== "string") return null;
    let minLen = pDbCfg.queryMinLength || 3;
    if (queryStr.length < minLen) return null;

    return PdbIndex.search(queryStr, "name").map(e => ({
        xuid: e.xuid,
        name: e.name,
        onlineTime: e.OnlineTime || 0
    }));
}, "UEssential", "queryPlayers");

ll.export((xuid, field) => {
    if (!config.get("playerDatabase") || !config.get("playerDatabase").enabled) return null;
    if (!xuid || typeof xuid !== "string") return null;

    let parsed = pdbGet(xuid);

    let regDataStr = regDb.read();
    let regData = regDataStr ? JSON.parse(regDataStr) : null;
    let regInfo = regData && regData.records ? regData.records[xuid] : null;

    let result = {
        name: parsed ? parsed.name : null,
        historyname: parsed && parsed.historyname ? parsed.historyname : [],
        registerDate: regInfo ? (regInfo.date + " " + regInfo.time) : null,
        lastOnlineTime: parsed && parsed.lastOnlineTime ? fmtTime(parsed.lastOnlineTime) : null,
        IPs: parsed && parsed.IPs ? parsed.IPs : [],
        clientIDs: parsed && parsed.clientIDs ? parsed.clientIDs : [],
        onlineTime: parsed && parsed.OnlineTime ? parsed.OnlineTime : 0
    };

    if (field && typeof field === "string") {
        return result[field] !== undefined ? result[field] : null;
    }
    return result;
}, "UEssential", "getPlayerData");

ll.export((targetXuid, targetName, amount, note, senderIdentity, strict) => {
    if (!targetXuid || typeof amount !== "number" || isNaN(amount) || amount === 0) return false;
    note = note || "";
    senderIdentity = senderIdentity || "System";

    let changeStr = amount > 0 ? "+" + amount : amount.toString();
    note = note + " [Amount Change:" + changeStr + "]";

    let ecoType = config.get("economy").type;
    let sbName = config.get("economy").sbName;
    let targetPlayer = mc.getPlayer(targetXuid);

    if (targetPlayer) {

        let success = false;
        if (amount > 0) {
            if (Eco.add(targetPlayer, amount)) success = true;
        } else {
            let absAmt = Math.abs(amount);
            if (Eco.reduce(targetPlayer, absAmt)) success = true;
        }

        if (success) {
            if (amount > 0) {
                targetPlayer.tell(PREFIX + tr(targetPlayer, "api.eco.add.online", { amount: amount, sender: senderIdentity, note: note }));
                csvLog("ApiEcoAdd", senderIdentity, `Added ${amount} to ${targetPlayer.realName} (Note: ${note})`);
            } else {
                targetPlayer.tell(PREFIX + tr(targetPlayer, "api.eco.reduce.online", { amount: Math.abs(amount), sender: senderIdentity, note: note }));
                csvLog("ApiEcoReduce", senderIdentity, `Reduced ${Math.abs(amount)} from ${targetPlayer.realName} (Note: ${note})`);
            }

            pushOfflineNotify(targetXuid, senderIdentity, note);
            return true;
        }
        return false;
    } else {

        targetName = targetName || targetXuid;

        if (ecoType === "llmoney") {

            let success = false;
            if (amount > 0) {
                if (money.add(targetXuid, amount)) success = true;
            } else {
                if (money.reduce(targetXuid, Math.abs(amount))) success = true;
            }

            if (success) {
                if (amount > 0) {
                    csvLog("ApiEcoAddOfflineLL", senderIdentity, `Added ${amount} to ${targetName} (Note: ${note})`);
                } else {
                    csvLog("ApiEcoReduceOfflineLL", senderIdentity, `Reduced ${Math.abs(amount)} from ${targetName} (Note: ${note})`);
                }
                pushOfflineNotify(targetXuid, senderIdentity, note);
                return true;
            }
            return false;
        } else {

            if (strict) {

                let idInfo = data.fromXuid(targetXuid);
                if (!idInfo || !idInfo.uuid) return false;
                let uuid = idInfo.uuid;

                let currentScore = mc.getPlayerScore(uuid, sbName);
                if (currentScore == null || isNaN(currentScore)) currentScore = 0;

                if (amount < 0 && currentScore + amount < 0) {

                    return false;
                }

                if (mc.getScoreObjective(sbName) === null) {
                    logger.error(`离线加币失败：全局计分项 ${sbName} 不存在，请先创建该计分板。`);
                    return false;
                }

                if (mc.setPlayerScore(uuid, sbName, currentScore + amount)) {
                    csvLog("ApiEcoStrictOfflineSB", senderIdentity, `Adjusted ${amount} for offline ${targetName} via strict SB (Note: ${note})`);
                    pushOfflineNotify(targetXuid, senderIdentity, note);
                    return true;
                }
                return false;
            } else {

                let offDb = JSON.parse(offlineDb.read() || "{}");
                if (!offDb[targetXuid]) offDb[targetXuid] = [];
                offDb[targetXuid].push({
                    senderName: senderIdentity,
                    senderXuid: "API",
                    amount: amount,
                    time: system.getTimeStr(),
                    note: note
                });
                offlineDb.write(JSON.stringify(offDb, null, 4));
                csvLog("ApiEcoOfflineQueue", senderIdentity, `Queued ${amount} for ${targetName} (Note: ${note})`);
                return true;
            }
        }
    }
}, "UEssential", "transferMoneyApi");

logger.setTitle("UEssential");
logger.info("UEssential " + VERSION.join(".") + " 加载成功！已全面强化跨插件API支持与离线经济事务控制列队支持。");

const WH_PLATFORM = "WebHub";
const WH_NS = "UEssential";
const WH_DISPATCH_EXPORT = "webhub.dispatch";
const WH_RETRY_INTERVAL_MS = 3000;
const WH_RETRY_LIMIT = 10;
const WH_PLAYER_MAX_ROWS = 20;
const WH_BAN_MAX_ROWS = 200;
const WH_AUDIT_MAX_ROWS = 300;
const WH_AUDIT_TAIL_BYTES = 2 * 1024 * 1024;
const WH_DIM_NAMES = ["主世界", "下界", "末地"];

let whRegistered = false;
let whDispatchBound = false;
let whRetryTimer = null;
let whRetryCount = 0;

let whCacheBans = { at: 0, data: null };
let whCacheAudit = { key: "", rows: null, events: null };
let whPageCache = null;

function whInvalidateCache(type) {
    if (type === "bans" || type === "all") whCacheBans = { at: 0, data: null };
}

function whCfg() {
    return config.get("webhub");
}

function whCall(name, ...args) {
    if (!ll.hasExported(WH_PLATFORM, name)) return null;
    return ll.imports(WH_PLATFORM, name)(...args);
}

function whStripColor(text) {
    return String(text === null || text === undefined ? "" : text).replace(/§[0-9a-zA-Z]/g, "");
}

function whDimName(dimid) {
    let idx = Number(dimid);
    return WH_DIM_NAMES[idx] || ("维度 " + dimid);
}

function whFmtTime(ts) {
    if (!ts) return null;
    let t = new Date(ts);
    let pad = (n) => (n < 10 ? "0" + n : "" + n);
    return t.getFullYear() + "-" + pad(t.getMonth() + 1) + "-" + pad(t.getDate())
        + " " + pad(t.getHours()) + ":" + pad(t.getMinutes());
}

function whMaskXuid(xuid) {
    let s = String(xuid || "");
    return s.length > 4 ? s.slice(0, 4) + "****" : "****";
}

function whMaskIp(ip) {
    let parts = String(ip || "").split(".");
    if (parts.length === 4) return parts[0] + "." + parts[1] + ".*.*";
    let s = String(ip || "");
    return s.length > 6 ? s.slice(0, 6) + "…" : "—";
}

function whMaskClient(id) {
    let s = String(id || "");
    return s.length > 4 ? s.slice(0, 4) + "…" : (s || "—");
}

function whCost(fn, ...args) {
    let v = Math.floor(fn(...args));
    if (isNaN(v) || v < 0) return 0;
    return v;
}

function whPlayerData(xuid) {
    return pdbGet(xuid);
}

function whBalance(xuid, player) {
    return getPlayerBalanceByXuid(xuid, player);
}

function whForbidden() {
    return JSON.stringify({ status: 403, body: { error: "需要管理员权限" } });
}

function whQueryPublicHomes() {
    let pubHomes = getPubHomes();
    let now = Date.now();
    let items = [];

    for (let key in pubHomes) {
        let home = pubHomes[key];
        if (!home || typeof home.x !== "number") continue;
        if (home.expireTime && home.expireTime <= now) continue;
        items.push({
            name: String(home.name || ""),
            publisher: String(home.publisherName || ""),
            dim: whDimName(home.dimid),
            x: Math.round(home.x),
            y: Math.round(home.y),
            z: Math.round(home.z),
            daysLeft: home.expireTime ? Math.ceil((home.expireTime - now) / 86400000) : null
        });
    }

    items.sort(function (a, b) {
        if (a.daysLeft === null && b.daysLeft === null) return a.name.localeCompare(b.name);
        if (a.daysLeft === null) return 1;
        if (b.daysLeft === null) return -1;
        return a.daysLeft - b.daysLeft;
    });

    return { total: items.length, items: items };
}

function whQueryProfile(acc) {
    let xuid = acc.xuid;
    let pData = whPlayerData(xuid);
    let records = regDb.get("records") || {};
    let regRec = records[xuid] || null;
    let homes = homeDb.get(xuid) || {};

    let pubHomes = getPubHomes();
    let published = 0;
    for (let key in pubHomes) {
        if (pubHomes[key] && pubHomes[key].publisherXuid === xuid) published++;
    }

    let eco = config.get("economy");
    return {
        name: pData ? pData.name : (acc.playerName || ""),
        historyNames: (pData && pData.historyname) ? pData.historyname : [],
        registerAt: regRec ? (regRec.date + " " + regRec.time) : null,
        onlineMinutes: pData ? Math.round(pData.OnlineTime || 0) : 0,
        lastOnlineAt: whFmtTime(pData ? pData.lastOnlineTime : null),
        homeCount: Object.keys(homes).length,
        publicHomeCount: published,
        balance: whBalance(xuid, mc.getPlayer(xuid)),
        economy: eco.type === "llmoney" ? "LLMoney" : ("计分板 " + eco.sbName)
    };
}

function whQueryNotice(acc) {
    let cfg = config.get("notice");
    let res = { enabled: !!cfg.enabled, content: whStripColor(cfg.content || "") };
    if (acc && acc.role === "admin") res.raw = cfg.content || "";
    return res;
}

function whQueryPrices(acc) {
    let xuid = acc.xuid;
    let items = [];

    let tprCfg = config.get("tpr");
    if (tprCfg.enabled) {
        let count = Util.getCount("tprCounts", xuid);
        items.push({
            key: "tpr", title: "随机传送", cmd: "/tpr", count: count,
            price: whCost(Formulas.tprCost, count),
            note: "冷却 " + tprCfg.cooldownSeconds + " 秒"
        });
    }

    let tpaCfg = config.get("tpa");
    if (tpaCfg.enabled) {
        let count = Util.getCount("tpaCounts", xuid);
        items.push({
            key: "tpa", title: "传送请求", cmd: "/tpa", count: count,
            price: whCost(Formulas.tpaCost, count),
            note: "被拒绝按 " + Math.round((tpaCfg.refundRate || 0) * 100) + "% 退还"
        });
    }

    let warpCfg = config.get("warp");
    if (warpCfg.enabled) {
        let count = Util.getCount("warpCounts", xuid);
        items.push({
            key: "warp", title: "地标传送", cmd: "/warp", count: count,
            price: whCost(Formulas.warpCost, count),
            note: ""
        });
    }

    let suicideCfg = config.get("suicide");
    if (suicideCfg.enabled) {
        let count = Util.getCount("suicideCounts", xuid);
        items.push({
            key: "suicide", title: "自杀", cmd: "/suicide", count: count,
            price: whCost(Formulas.suicideCost, count),
            note: ""
        });
    }

    let backCfg = config.get("back");
    if (backCfg.enabled) {
        let count = Util.getCount("backCounts", xuid);
        let maxIndex = Math.max(1, Math.min(10, backCfg.maxDeathRecords || 5));
        let variants = [];
        for (let i = 1; i <= maxIndex; i++) {
            variants.push({ label: "第 " + i + " 条死亡记录", price: whCost(Formulas.backCost, count, i) });
        }
        items.push({
            key: "back", title: "返回死亡点", cmd: "/back", count: count,
            variants: variants, note: "记录越新费用越高"
        });
    }

    let homeCfg = config.get("home");
    if (homeCfg.enabled) {
        let homeCount = Object.keys(homeDb.get(xuid) || {}).length;
        items.push({
            key: "homeAdd", title: "新建家园", cmd: "/home add", count: homeCount,
            price: whCost(Formulas.homeAddCost, homeCount),
            note: "已有 " + homeCount + " 个家园"
        });

        let goCount = Util.getCount("homeGoCounts", xuid);
        items.push({
            key: "homeGo", title: "回到家园", cmd: "/home go", count: goCount,
            price: whCost(Formulas.homeGoCost, goCount),
            note: ""
        });

        let pubCfg = homeCfg.publish || {};
        if (pubCfg.enabled) {
            let maxDays = pubCfg.maxDays || 30;
            let dayList = [1, 7, maxDays];
            let picked = [];
            for (let day of dayList) {
                if (day >= 1 && day <= maxDays && picked.indexOf(day) < 0) picked.push(day);
            }
            let variants = picked.map((day) => ({ label: day + " 天", price: whCost(Formulas.homePublishCost, day) }));
            items.push({
                key: "homePublish", title: "公开家园", cmd: "/home publish", count: null,
                variants: variants, note: "最长 " + maxDays + " 天"
            });
        }
    }

    let tpsCfg = config.get("tps");
    if (tpsCfg.enabled && tpsCfg.playerEnabled) {
        let count = Util.getCount("tpsCounts", xuid);
        items.push({
            key: "tps", title: "查询 TPS", cmd: "/tps", count: count,
            price: whCost(Formulas.tpsCost, count),
            note: ""
        });
    }

    let eco = config.get("economy");
    return {
        economy: eco.type === "llmoney" ? "LLMoney" : ("计分板 " + eco.sbName),
        balance: whBalance(xuid, mc.getPlayer(xuid)),
        today: Util.getTodayStr(),
        items: items
    };
}

function whQueryBans() {
    let cfg = whCfg();
    let now = Date.now();
    if (whCacheBans.data && now - whCacheBans.at < cfg.cacheTtlMs) return whCacheBans.data;

    let bans = banDb.get("list") || [];
    let items = [];
    let limit = Math.min(bans.length, WH_BAN_MAX_ROWS);
    for (let i = bans.length - 1; i >= 0 && items.length < limit; i--) {
        let ban = bans[i];
        items.push({
            id: ban.id,
            names: (ban.names || []).join(" / "),
            xuid: (ban.xuids && ban.xuids.length) ? whMaskXuid(ban.xuids[0]) : "",
            ips: (ban.ips || []).map(whMaskIp).join(" / "),
            clients: (ban.clientIds || []).map(whMaskClient).join(" / "),
            reason: ban.reason || "",
            expireAt: whFmtTime(ban.expireTime),
            permanent: !ban.expireTime
        });
    }

    let data = { total: bans.length, items: items };
    whCacheBans = { at: now, data: data };
    return data;
}

function whQueryPlayers(keyword) {
    let query = String(keyword || "").trim().toLowerCase();
    let dbCfg = config.get("playerDatabase");
    let minLength = dbCfg.queryMinLength || 3;
    if (query.length < minLength) {
        return { total: 0, items: [], minLength: minLength, message: "关键词至少 " + minLength + " 个字符" };
    }

    let matched = PdbIndex.search(query, "name");
    matched.sort(function (a, b) { return (b.OnlineTime || 0) - (a.OnlineTime || 0); });
    let truncated = matched.length > WH_PLAYER_MAX_ROWS;
    let banLookup = buildActiveBanLookup();
    let items = matched.slice(0, WH_PLAYER_MAX_ROWS).map(function (e) {
        return {
            name: e.name || "",
            xuid: whMaskXuid(e.xuid),
            onlineMinutes: Math.round(e.OnlineTime || 0),
            lastOnlineAt: whFmtTime(e.lastOnlineTime),
            historyNames: e.historyname || [],
            online: !!mc.getPlayer(e.xuid),
            banned: !!banLookup.find(e.xuid, e.name),
            notesCount: e.notesCount || 0,
            lastOs: e.lastOs || ""
        };
    });

    return {
        total: items.length,
        items: items,
        truncated: truncated,
        minLength: minLength
    };
}

function whQueryPlayerDetail(name) {
    let targetName = String(name || "").trim();
    if (!targetName) return { status: 400, body: { error: "请提供玩家名" } };
    let target = whFindPlayerExact(targetName);
    if (!target) return { status: 404, body: { error: "未找到该玩家档案" } };

    let xuid = target.xuid;
    let pData = pdbGet(xuid);
    let onlinePlayer = mc.getPlayer(xuid);
    let records = regDb.get("records") || {};
    let regRec = records[xuid] || null;
    let homes = homeDb.get(xuid) || {};
    let pubHomes = getPubHomes();
    let published = 0;
    for (let key in pubHomes) {
        if (pubHomes[key] && pubHomes[key].publisherXuid === xuid) published++;
    }
    let activeBan = findActiveBanByXuidOrName(xuid, target.name);
    let alts = PdbIndex.findAlts(xuid);
    let eco = config.get("economy");

    return {
        name: pData ? pData.name : target.name,
        online: !!onlinePlayer,
        registerAt: regRec ? (regRec.date + " " + regRec.time) : (pData && pData.firstJoinTime ? whFmtTime(pData.firstJoinTime) : null),
        onlineMinutes: pData ? Math.round(pData.OnlineTime || 0) : 0,
        lastOnlineAt: whFmtTime(pData ? pData.lastOnlineTime : null),
        loginCount: pData ? (pData.loginCount || 0) : 0,
        lastOs: pData ? (pData.lastOs || "") : "",
        historyNames: (pData && pData.historyname) ? pData.historyname : [],
        homeCount: Object.keys(homes).length,
        publicHomeCount: published,
        balance: whBalance(xuid, onlinePlayer),
        economy: eco.type === "llmoney" ? "LLMoney" : ("计分板 " + eco.sbName),
        banned: !!activeBan,
        banReason: activeBan ? (activeBan.reason || "") : "",
        banExpireAt: activeBan ? (activeBan.expireTime ? whFmtTime(activeBan.expireTime) : "永久") : "",
        altIpCount: alts.sameIp.length,
        altCidCount: alts.sameCid.length,
        notes: (pData && Array.isArray(pData.notes)) ? pData.notes : [],
        banHistory: (pData && Array.isArray(pData.banHistory)) ? pData.banHistory : []
    };
}

function whQueryExemptIps() {
    return { items: getExemptIps() };
}

function whAuditDates() {
    let days = Math.max(1, Math.min(7, whCfg().auditTailDays || 3));
    let now = Date.now();
    let list = [];
    let pad = (n) => (n < 10 ? "0" + n : "" + n);
    for (let i = 0; i < days; i++) {
        let d = new Date(now - i * 86400000);
        list.push(d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()));
    }
    return list;
}

function whReadTail(path, maxBytes) {
    if (!File.exists(path)) return null;
    let fi = new File(path, file.ReadMode);
    let size = fi.size;
    let text;
    if (size > maxBytes) {
        fi.seekTo(size - maxBytes);
        text = fi.readSync(maxBytes) || "";
        let newline = text.indexOf("\n");
        if (newline >= 0) text = text.substring(newline + 1);
    } else {
        text = fi.readAllSync() || "";
    }
    fi.close();
    return text;
}

function whParseCsvLine(line) {
    let out = [];
    let cur = "";
    let quoted = false;
    for (let i = 0; i < line.length; i++) {
        let ch = line.charAt(i);
        if (quoted) {
            if (ch === '"') {
                if (line.charAt(i + 1) === '"') { cur += '"'; i++; }
                else quoted = false;
            } else {
                cur += ch;
            }
        } else if (ch === '"') {
            quoted = true;
        } else if (ch === ",") {
            out.push(cur);
            cur = "";
        } else {
            cur += ch;
        }
    }
    out.push(cur);
    return out;
}

function whQueryAudit(date, eventFilter, keyword) {
    let dates = whAuditDates();
    if (dates.indexOf(date) < 0) date = dates[0];

    let path = LOG_PATH + "/" + date + ".csv";
    let size = -1;
    if (File.exists(path)) {
        let fi = new File(path, file.ReadMode);
        size = fi.size;
        fi.close();
    }
    if (size < 0) {
        return { date: date, dates: dates, total: 0, items: [], events: {}, truncated: false };
    }

    let cacheKey = date + "|" + size;
    if (!whCacheAudit.rows || whCacheAudit.key !== cacheKey) {
        let text = whReadTail(path, WH_AUDIT_TAIL_BYTES) || "";
        let lines = text.split(/\r?\n/);
        let rows = [];
        let events = {};
        let start = (lines.length > 0 && /^"?Time"?\s*,/.test(lines[0])) ? 1 : 0;

        for (let i = start; i < lines.length; i++) {
            let line = lines[i];
            if (!line) continue;
            let cols = whParseCsvLine(line);
            if (cols.length < 4) continue;
            let event = cols[2];
            events[event] = (events[event] || 0) + 1;
            rows.push({ time: cols[0], player: cols[1], event: event, data: cols.slice(3).join(",") });
        }

        rows.reverse();
        whCacheAudit = { key: cacheKey, rows: rows, events: events };
    }

    let items = whCacheAudit.rows;
    if (eventFilter) {
        items = items.filter((row) => row.event === eventFilter);
    }
    if (keyword) {
        items = items.filter((row) => (row.player + " " + row.event + " " + row.data).toLowerCase().indexOf(keyword) >= 0);
    }

    let total = items.length;
    return {
        date: date,
        dates: dates,
        total: total,
        events: whCacheAudit.events,
        items: items.slice(0, WH_AUDIT_MAX_ROWS),
        truncated: total > WH_AUDIT_MAX_ROWS
    };
}

function whQueryWords() {
    let cfg = config.get("wordFilter") || {};
    return { enabled: !!cfg.enabled, words: cfg.words || [] };
}

function whFindPlayerExact(name) {
    let lower = String(name).trim().toLowerCase();
    if (!lower) return null;

    let online = mc.getOnlinePlayers();
    for (let player of online) {
        if (player.realName && player.realName.toLowerCase() === lower) {
            return { xuid: player.xuid, name: player.realName };
        }
    }

    let entry = PdbIndex.findExactName(name);
    if (entry) return { xuid: entry.xuid, name: entry.name };
    return null;
}

function whActNoticeSet(body, acc) {
    let content = typeof body.content === "string" ? body.content : "";
    if (content.length === 0) return { status: 400, body: { error: "公告内容不能为空" } };
    if (content.length > 4000) return { status: 400, body: { error: "公告不能超过 4000 个字符" } };

    let cfg = config.get("notice");
    cfg.content = content;
    config.set("notice", cfg);
    csvLog("WebAction", acc.playerName || acc.username || "?", "notice.set (" + content.length + " chars)");
    return { ok: true, length: content.length };
}

function whActBanAdd(body, acc) {
    let name = String(body.name || "").trim();
    let reason = String(body.reason || "").trim().slice(0, 200);
    let days = (body.days === "" || body.days === null || body.days === undefined) ? 0 : parseInt(body.days, 10);

    if (!name) return { status: 400, body: { error: "请填写玩家名" } };
    if (!isFinite(days) || days < 0 || days > 3650) {
        return { status: 400, body: { error: "封禁天数需为 0 (永久) 或 1 到 3650 之间" } };
    }

    let target = whFindPlayerExact(name);
    if (!target) return { status: 404, body: { error: "玩家数据库里没有这个名字，请确认拼写" } };
    if (checkLocalBan(target.xuid, target.name, "", "").banned) {
        return { status: 409, body: { error: "该玩家已在封禁中" } };
    }

    let banDays = days === 0 ? null : days;
    let info = { xuid: [target.xuid], name: [target.name], ip: [], clientId: [] };
    let pData = pdbGet(target.xuid);
    if (pData) {
        if (pData.name && !info.name.includes(pData.name)) info.name.push(pData.name);
        (pData.historyname || []).forEach(n => { if (!info.name.includes(n)) info.name.push(n); });
        (pData.IPs || []).forEach(ip => { if (!isExemptIp(ip) && !info.ip.includes(ip)) info.ip.push(ip); });
        (pData.clientIDs || []).forEach(cid => { if (!info.clientId.includes(cid)) info.clientId.push(cid); });
    }

    addLocalBan(info, reason, banDays);
    let opName = acc.playerName || acc.username || "WebAdmin";
    appendBanHistory([target.xuid], "BAN", opName, banDays, reason);

    let online = mc.getPlayer(target.xuid);
    if (online) {
        online.kick(tr(online, "ban.kick.local", { reason: reason || tr(online, "ban.reason.default") }));
    }

    csvLog("WebAction", opName, "ban.add " + target.name + " " + (banDays ? banDays + "d" : "forever") + " (" + reason + ")");
    return { ok: true, name: target.name };
}

function whActBanUnban(body, acc) {
    let id = String(body.id || "");
    if (!id) return { status: 400, body: { error: "缺少封禁记录 ID" } };

    let opName = acc.playerName || acc.username || "WebAdmin";
    let res = unbanById(id, opName);
    if (res.ok) {
        csvLog("WebAction", opName, "ban.unban " + res.namesStr);
        return { ok: true, names: res.namesStr };
    }
    return { status: 404, body: { error: "这条封禁记录不存在，可能已过期或已被解除" } };
}

function whActBanExempt(body, acc, isAdd) {
    let rule = String(body.rule || "").trim();
    if (!rule) return { status: 400, body: { error: "请填写 IP 或 CIDR 网段" } };
    let opName = acc.playerName || acc.username || "WebAdmin";
    if (isAdd) {
        let res = addExemptIp(rule, opName);
        if (!res.ok) {
            if (res.reason === "duplicate") return { status: 409, body: { error: "该排除规则已存在" } };
            return { status: 400, body: { error: "IP 或 CIDR 格式无效（例：127.0.0.1 或 192.168.0.0/16）" } };
        }
        csvLog("WebAction", opName, "ban_exempt.add " + res.rule);
        return { ok: true, rule: res.rule, total: res.total };
    } else {
        let res = removeExemptIp(rule, opName);
        if (!res.ok) return { status: 404, body: { error: "名单中没有这条规则" } };
        csvLog("WebAction", opName, "ban_exempt.remove " + res.rule);
        return { ok: true, rule: res.rule, total: res.total };
    }
}

function whActPlayerNote(body, acc, isAdd) {
    let name = String(body.name || "").trim();
    if (!name) return { status: 400, body: { error: "缺少玩家名" } };
    let target = whFindPlayerExact(name);
    if (!target) return { status: 404, body: { error: "玩家不存在" } };
    let pData = pdbGet(target.xuid);
    if (!pData) return { status: 404, body: { error: "玩家档案尚未初始化" } };
    if (!Array.isArray(pData.notes)) pData.notes = [];
    let opName = acc.playerName || acc.username || "WebAdmin";

    if (isAdd) {
        let text = String(body.text || "").trim();
        if (!text) return { status: 400, body: { error: "备注内容不能为空" } };
        if (text.length > 200) return { status: 400, body: { error: "备注不能超过 200 个字符" } };
        pData.notes.unshift({ time: fmtTime(Date.now()), operator: opName, text: text });
        pdbSet(target.xuid, pData);
        csvLog("WebAction", opName, "player_note.add " + target.name + ": " + text);
        return { ok: true, total: pData.notes.length };
    } else {
        let idx = parseInt(body.index, 10);
        if (isNaN(idx) || idx < 0 || idx >= pData.notes.length) {
            return { status: 404, body: { error: "该条备注不存在" } };
        }
        let removed = pData.notes.splice(idx, 1)[0];
        pdbSet(target.xuid, pData);
        csvLog("WebAction", opName, "player_note.remove " + target.name + ": " + (removed ? removed.text : ""));
        return { ok: true, total: pData.notes.length };
    }
}

function whActWordFilter(body, acc, isAdd) {
    let word = String(body.word || "").trim();
    if (!word) return { status: 400, body: { error: "请填写敏感词" } };
    if (word.length > 20) return { status: 400, body: { error: "敏感词不能超过 20 个字符" } };

    let cfg = config.get("wordFilter") || {};
    let words = cfg.words || [];
    let index = words.indexOf(word);

    if (isAdd) {
        if (index >= 0) return { ok: true, duplicated: true, total: words.length };
        words.push(word);
    } else {
        if (index < 0) return { status: 404, body: { error: "词库里没有这个词" } };
        words.splice(index, 1);
    }

    cfg.words = words;
    config.set("wordFilter", cfg);
    csvLog("WebAction", acc.playerName || acc.username || "?", (isAdd ? "wordfilter.add " : "wordfilter.remove ") + word);
    return { ok: true, total: words.length };
}

function whHandleAction(name, body, acc, isAdmin) {
    if (!whCfg().allowAdminActions) {
        return JSON.stringify({ status: 403, body: { error: "服主已关闭网页管理功能" } });
    }
    if (!isAdmin) return whForbidden();

    if (name === "notice_set") return JSON.stringify(whActNoticeSet(body, acc));
    if (name === "ban_add") return JSON.stringify(whActBanAdd(body, acc));
    if (name === "ban_unban") return JSON.stringify(whActBanUnban(body, acc));
    if (name === "ban_exempt_add") return JSON.stringify(whActBanExempt(body, acc, true));
    if (name === "ban_exempt_remove") return JSON.stringify(whActBanExempt(body, acc, false));
    if (name === "player_note_add") return JSON.stringify(whActPlayerNote(body, acc, true));
    if (name === "player_note_remove") return JSON.stringify(whActPlayerNote(body, acc, false));
    if (name === "wordfilter_add") return JSON.stringify(whActWordFilter(body, acc, true));
    if (name === "wordfilter_remove") return JSON.stringify(whActWordFilter(body, acc, false));

    return JSON.stringify({ status: 404, body: { error: "未声明的动作：" + name } });
}

function whDispatch(reqJson) {
    let req;
    try {
        req = JSON.parse(reqJson);
    } catch (e) {
        return JSON.stringify({ status: 400, body: { error: "请求不是合法 JSON" } });
    }

    let path = req.path || "";
    let acc = req.account || {};
    let isAdmin = acc.role === "admin";

    if (req.kind === "action") {
        return whHandleAction(path, req.body || {}, acc, isAdmin);
    }

    if (path === "homes.public") return JSON.stringify(whQueryPublicHomes());
    if (path === "notice.get") return JSON.stringify(whQueryNotice(acc));

    if (path === "me.profile") {
        if (!acc.xuid) return JSON.stringify({ status: 401, body: { error: "请先登录" } });
        return JSON.stringify(whQueryProfile(acc));
    }

    if (path === "prices") {
        if (!acc.xuid) return JSON.stringify({ status: 401, body: { error: "请先登录" } });
        return JSON.stringify(whQueryPrices(acc));
    }

    if (path === "admin.bans") {
        if (!isAdmin) return whForbidden();
        return JSON.stringify(whQueryBans());
    }

    if (path === "admin.players") {
        if (!isAdmin) return whForbidden();
        return JSON.stringify(whQueryPlayers((req.query || {}).q));
    }

    if (path === "admin.player_detail") {
        if (!isAdmin) return whForbidden();
        return JSON.stringify(whQueryPlayerDetail((req.query || {}).name));
    }

    if (path === "admin.exempt_ips") {
        if (!isAdmin) return whForbidden();
        return JSON.stringify(whQueryExemptIps());
    }

    if (path === "admin.audit") {
        if (!isAdmin) return whForbidden();
        let query = req.query || {};
        return JSON.stringify(whQueryAudit(query.date || "", query.event || "", String(query.keyword || "").toLowerCase()));
    }

    if (path === "admin.words") {
        if (!isAdmin) return whForbidden();
        return JSON.stringify(whQueryWords());
    }

    return JSON.stringify({ status: 404, body: { error: "未知接口：" + path } });
}

const WH_CSS = `
body{font:14px/1.6 -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;
     margin:0;padding:16px;background:var(--bg2,#161b22);color:var(--fg,#e6edf3)}
h1{font-size:17px;font-weight:500;margin:0 0 4px}
.sub{color:var(--fg2,#9aa7b4);font-size:12.5px;margin:0 0 14px}
.card{background:var(--bg3,#1d242e);border:1px solid var(--line,#2a3441);
      border-radius:var(--radius,14px);padding:14px;margin-bottom:12px;overflow-x:auto}
.bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin-bottom:12px}
.stat{background:var(--bg3,#1d242e);border:1px solid var(--line,#2a3441);border-radius:10px;padding:10px 12px}
.stat .k{color:var(--fg3,#7d8896);font-size:12px}
.stat .v{font-size:20px;font-weight:500;font-variant-numeric:tabular-nums}
table{width:100%;border-collapse:collapse;font-size:13px}
th,td{text-align:left;padding:7px 8px;border-bottom:1px solid var(--line,#232c38);vertical-align:top}
th{color:var(--fg3,#7d8896);font-weight:400;font-size:12px;white-space:nowrap}
td.n,th.n{text-align:right;font-variant-numeric:tabular-nums}
tr.sub td{background:transparent;color:var(--fg2,#9aa7b4);font-size:12.5px;padding-top:3px;padding-bottom:3px}
.muted{color:var(--fg3,#7d8896)}
.mono{font-family:ui-monospace,Consolas,monospace;font-size:12px}
input,select,textarea{font:inherit;background:var(--bg2,#0f141a);color:var(--fg,#e6edf3);
      border:1px solid var(--line,#2a3441);border-radius:8px;padding:7px 10px}
textarea{width:100%;min-height:120px;resize:vertical;box-sizing:border-box}
button{font:inherit;background:var(--bg3,#1d242e);color:var(--fg,#e6edf3);
       border:1px solid var(--line,#2a3441);border-radius:8px;padding:6px 12px;cursor:pointer}
button.primary{background:var(--accent2,#2d7ff9);border-color:var(--accent2,#2d7ff9);color:#fff}
button.mini{padding:3px 9px;font-size:12px}
button.danger{border-color:var(--err,#e24b4a);color:var(--err,#e24b4a)}
button:disabled{opacity:.45;cursor:default}
.tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px}
.tab{padding:6px 13px;border-radius:8px;border:1px solid var(--line,#2a3441);cursor:pointer;
     color:var(--fg2,#9aa7b4);font-size:13px}
.tab.on{background:var(--accent-soft,#23405f);border-color:var(--accent2,#2d7ff9);color:var(--fg,#e6edf3)}
.pill{display:inline-block;padding:1px 9px;border-radius:99px;font-size:12px;margin:0 4px 4px 0;
      background:var(--accent-soft,#23405f);color:var(--fg,#e6edf3)}
.pill a{cursor:pointer;opacity:.6;margin-left:4px}
.empty{color:var(--fg3,#7d8896);padding:16px 4px;text-align:center}
.err{color:var(--err,#e08b8b);font-size:13px;margin-top:8px}
.ok{color:var(--ok,#5dcaa5);font-size:13px;margin-top:8px}
.tip{color:var(--fg3,#7d8896);font-size:12px;margin-top:4px}
pre{white-space:pre-wrap;word-break:break-word;margin:0;font:inherit;line-height:1.7}
.dl{display:grid;grid-template-columns:110px 1fr;gap:8px 12px;font-size:13px}
.dl .k{color:var(--fg3,#7d8896)}
`;

const WH_JS_COMMON = `
function esc(s){return String(s===null||s===undefined?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");}
function num(n){if(n===null||n===undefined||isNaN(n))return "-";return Number(n).toLocaleString("zh-CN");}
function call(p,o){return window.WEBHUB.call(p,o||{});}
function act(n,p){return window.WEBHUB.action(n,p||{});}
function box(id,msg,cls){var el=document.getElementById(id);if(!el)return;el.textContent=msg;el.className=cls||"err";el.style.display="block";}
function hide(id){var el=document.getElementById(id);if(el)el.style.display="none";}
function errText(e){if(!e)return "未知错误";if(e.code==="FORBIDDEN")return "需要管理员权限";return e.message||e.code||String(e);}
function twice(btn,label,fn){
  if(btn.__armed){clearTimeout(btn.__t);btn.__armed=false;btn.textContent=label;btn.classList.remove("danger");fn();return;}
  btn.__armed=true;btn.textContent="再点一次确认";btn.classList.add("danger");
  btn.__t=setTimeout(function(){btn.__armed=false;btn.textContent=label;btn.classList.remove("danger");},3000);
}
`;

function whShell(title, sub, body, script) {
    return '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8">'
        + '<meta name="viewport" content="width=device-width,initial-scale=1">'
        + '<style>' + WH_CSS + '</style></head><body>'
        + '<h1>' + title + '</h1><div class="sub">' + sub + '</div>'
        + body
        + '<script>' + WH_JS_COMMON + script + '</script></body></html>';
}

const WH_BODY_HOMES = `
<div class="card">
  <div class="bar">
    <input id="kw" placeholder="搜索家园名或发布者" style="flex:1;min-width:150px">
    <select id="dim">
      <option value="">全部维度</option>
      <option value="主世界">主世界</option>
      <option value="下界">下界</option>
      <option value="末地">末地</option>
    </select>
  </div>
  <table><thead><tr><th>家园</th><th>发布者</th><th>维度</th><th class="n">坐标</th><th class="n">剩余</th></tr></thead>
  <tbody id="tb"></tbody></table>
  <div class="empty" id="empty" style="display:none">还没有玩家公开家园</div>
  <div class="err" id="err" style="display:none"></div>
</div>
<div class="tip">在游戏内执行 /home publish 可以把自己的家园公开到这里，到期自动下架。</div>
`;

const WH_SCRIPT_HOMES = `
var all=[];
function render(){
  var kw=document.getElementById("kw").value.trim().toLowerCase();
  var dim=document.getElementById("dim").value;
  var rows=all.filter(function(h){
    if(dim&&h.dim!==dim)return false;
    if(kw&&(h.name+" "+h.publisher).toLowerCase().indexOf(kw)<0)return false;
    return true;
  });
  document.getElementById("tb").innerHTML=rows.map(function(h){
    return "<tr><td>"+esc(h.name)+"</td><td class='muted'>"+esc(h.publisher)+"</td><td>"+esc(h.dim)+"</td>"
      +"<td class='n mono'>"+h.x+", "+h.y+", "+h.z+"</td>"
      +"<td class='n'>"+(h.daysLeft===null?"长期":h.daysLeft+" 天")+"</td></tr>";
  }).join("");
  document.getElementById("empty").style.display=rows.length?"none":"block";
}
async function load(){
  try{ var d=await call("homes.public"); }
  catch(e){ box("err","读取失败："+errText(e)); return; }
  hide("err"); all=d.items||[]; render();
}
document.getElementById("kw").oninput=render;
document.getElementById("dim").onchange=render;
load();
`;

const WH_BODY_PRICES = `
<div class="grid">
  <div class="stat"><div class="k">当前余额</div><div class="v" id="bal">-</div></div>
  <div class="stat"><div class="k">经济来源</div><div class="v" id="eco" style="font-size:14px">-</div></div>
  <div class="stat"><div class="k">计费日</div><div class="v" id="day" style="font-size:14px">-</div></div>
</div>
<div class="card">
  <table><thead><tr><th>服务</th><th>指令</th><th class="n">今日已用</th><th class="n">下一次费用</th></tr></thead>
  <tbody id="tb"></tbody></table>
  <div class="err" id="err" style="display:none"></div>
</div>
<div class="tip">费用按「今日已用次数」逐次递增，每天零点重置；实际扣费以游戏内为准。</div>
`;

const WH_SCRIPT_PRICES = `
async function load(){
  var d;
  try{ d=await call("prices"); }
  catch(e){ box("err","读取失败："+errText(e)); return; }
  hide("err");
  document.getElementById("bal").textContent=num(d.balance);
  document.getElementById("eco").textContent=d.economy;
  document.getElementById("day").textContent=d.today;
  var html="";
  (d.items||[]).forEach(function(it){
    if(it.variants&&it.variants.length){
      html+="<tr><td>"+esc(it.title)+"</td><td class='muted mono'>"+esc(it.cmd)+"</td><td class='n'>-</td><td class='n muted'>按档计费</td></tr>";
      it.variants.forEach(function(v){
        html+="<tr class='sub'><td></td><td>"+esc(v.label)+"</td><td></td><td class='n'>"+num(v.price)+"</td></tr>";
      });
    }else{
      html+="<tr><td>"+esc(it.title)+"</td><td class='muted mono'>"+esc(it.cmd)+"</td><td class='n'>"+it.count+"</td><td class='n'>"+num(it.price)+"</td></tr>";
    }
  });
  document.getElementById("tb").innerHTML=html;
}
load();
`;

const WH_BODY_ME = `
<div class="card">
  <div class="dl">
    <div class="k">玩家名</div><div id="name">-</div>
    <div class="k">注册时间</div><div id="reg">-</div>
    <div class="k">累计在线</div><div id="online">-</div>
    <div class="k">最后上线</div><div id="last">-</div>
    <div class="k">家园数量</div><div id="homes">-</div>
    <div class="k">公开中的家园</div><div id="pubs">-</div>
    <div class="k">当前余额</div><div id="bal">-</div>
    <div class="k">历史名字</div><div id="hist">-</div>
  </div>
  <div class="err" id="err" style="display:none"></div>
</div>
<div class="tip">数据每 5 秒随在线时长统计刷新；余额以游戏内为准。</div>
`;

const WH_SCRIPT_ME = `
function hours(m){
  if(m<60)return m+" 分钟";
  var h=Math.floor(m/60),r=m%60;
  return h+" 小时"+(r?" "+r+" 分钟":"");
}
async function load(){
  var d;
  try{ d=await call("me.profile"); }
  catch(e){ box("err","读取失败："+errText(e)); return; }
  hide("err");
  document.getElementById("name").textContent=d.name||"-";
  document.getElementById("reg").textContent=d.registerAt||"无记录";
  document.getElementById("online").textContent=hours(d.onlineMinutes||0);
  document.getElementById("last").textContent=d.lastOnlineAt||"-";
  document.getElementById("homes").textContent=(d.homeCount||0)+" 个";
  document.getElementById("pubs").textContent=(d.publicHomeCount||0)+" 个";
  document.getElementById("bal").textContent=num(d.balance)+" ("+d.economy+")";
  document.getElementById("hist").textContent=(d.historyNames&&d.historyNames.length)?d.historyNames.join(" / "):"无";
}
load();
`;

const WH_BODY_NOTICE = `
<div class="card">
  <pre id="content">加载中…</pre>
  <div class="err" id="err" style="display:none"></div>
</div>
<div class="tip" id="tip"></div>
`;

const WH_SCRIPT_NOTICE = `
async function load(){
  var d;
  try{ d=await call("notice.get"); }
  catch(e){ box("err","读取失败："+errText(e)); return; }
  hide("err");
  document.getElementById("content").textContent=d.content||"（暂无公告）";
  document.getElementById("tip").textContent=d.enabled?"":"注意：公告功能当前已在服务器关闭，这里显示的是历史文案。";
}
load();
`;

const WH_BODY_ADMIN = `
<div class="tabs">
  <div class="tab on" id="tab-bans">封禁管理</div>
  <div class="tab" id="tab-players">玩家检索</div>
  <div class="tab" id="tab-audit">审计日志</div>
  <div class="tab" id="tab-notice">公告</div>
  <div class="tab" id="tab-words">敏感词</div>
</div>

<div id="panel-bans" style="display:block">
  <div class="card">
    <div class="bar">
      <input id="banName" placeholder="玩家名" style="width:130px">
      <input id="banDays" placeholder="天数 (0=永久)" value="7" style="width:105px">
      <input id="banReason" placeholder="原因（可选）" style="flex:1;min-width:130px">
      <button class="primary" id="banBtn">封禁</button>
    </div>
    <table><thead><tr><th>玩家</th><th>原因</th><th>到期</th><th class="mono">IP</th><th></th></tr></thead>
    <tbody id="banTb"></tbody></table>
    <div class="err" id="banErr" style="display:none"></div>
    <div class="ok" id="banOk" style="display:none"></div>
  </div>
  <div class="card">
    <div style="font-weight:500;margin-bottom:8px">排除 IP / 网段管理（封禁豁免）</div>
    <div class="bar">
      <input id="exInput" placeholder="输入精确 IP 或 CIDR 网段，如 127.0.0.1 或 192.168.0.0/16" style="flex:1;min-width:200px">
      <button class="primary" id="exBtn">添加排除规则</button>
    </div>
    <div id="exList" style="margin-bottom:6px"></div>
    <div class="err" id="exErr" style="display:none"></div>
    <div class="ok" id="exOk" style="display:none"></div>
    <div class="tip">命中名单的 IP 不参与封禁判定，也不会写入封禁记录；支持 IPv4 与 IPv6。</div>
  </div>
</div>

<div id="panel-players" style="display:none">
  <div class="card">
    <div class="bar">
      <input id="pq" placeholder="输入名字片段（至少 3 个字符）" style="flex:1;min-width:180px">
      <button class="primary" id="pBtn">检索</button>
    </div>
    <table><thead><tr><th>玩家</th><th class="n">累计在线</th><th>最后上线</th><th>设备 / 备注</th><th></th></tr></thead>
    <tbody id="pTb"></tbody></table>
    <div class="err" id="pErr" style="display:none"></div>
    <div class="tip" id="pTip"></div>
  </div>
  <div class="card" id="pDetail" style="display:none"></div>
</div>

<div id="panel-audit" style="display:none">
  <div class="card">
    <div class="bar">
      <select id="auDate"></select>
      <select id="auEvent">
        <option value="">全部事件</option>
        <option>Home</option><option>Warp</option><option>BanCheck</option>
        <option>ApiEcoAdd</option><option>ApiEcoReduce</option><option>WebAction</option>
      </select>
      <input id="auKw" placeholder="搜索玩家或内容" style="flex:1;min-width:150px">
      <button id="auBtn">刷新</button>
    </div>
    <table><thead><tr><th style="width:80px">时间</th><th style="width:130px">玩家</th><th style="width:110px">事件</th><th>内容</th></tr></thead>
    <tbody id="auTb"></tbody></table>
    <div class="err" id="auErr" style="display:none"></div>
    <div class="tip" id="auTip"></div>
  </div>
</div>

<div id="panel-notice" style="display:none">
  <div class="card">
    <textarea id="ntText" placeholder="公告内容，支持 § 颜色码和换行"></textarea>
    <div class="bar" style="margin-top:10px">
      <button class="primary" id="ntBtn">保存公告</button>
      <span class="muted" id="ntInfo"></span>
    </div>
    <div class="err" id="ntErr" style="display:none"></div>
    <div class="ok" id="ntOk" style="display:none"></div>
  </div>
</div>

<div id="panel-words" style="display:none">
  <div class="card">
    <div class="bar">
      <input id="wfInput" placeholder="要屏蔽的词" style="flex:1;min-width:150px">
      <button class="primary" id="wfBtn">添加</button>
    </div>
    <div id="wfList" style="margin-bottom:10px"></div>
    <div class="err" id="wfErr" style="display:none"></div>
    <div class="ok" id="wfOk" style="display:none"></div>
    <div class="tip" id="wfTip"></div>
  </div>
</div>
`;

const WH_SCRIPT_ADMIN = `
var TABS=["bans","players","audit","notice","words"];
function show(name){
  TABS.forEach(function(k){
    document.getElementById("tab-"+k).className="tab"+(k===name?" on":"");
    document.getElementById("panel-"+k).style.display=(k===name?"block":"none");
  });
  if(name==="bans"){loadBans();loadExempts();}
  if(name==="audit")loadAudit();
  if(name==="notice")loadNotice();
  if(name==="words")loadWords();
}
TABS.forEach(function(k){document.getElementById("tab-"+k).onclick=function(){show(k);};});

async function loadExempts(){
  hide("exErr");
  try{
    var d=await call("admin.exempt_ips");
    var wrap=document.getElementById("exList");
    var list=d.items||[];
    if(!list.length){ wrap.innerHTML="<span class='muted'>暂无排除规则</span>"; return; }
    wrap.innerHTML=list.map(function(r){
      return "<span class='pill mono'>"+esc(r)+"<a data-r='"+esc(r)+"'>×</a></span>";
    }).join("");
    Array.prototype.forEach.call(wrap.querySelectorAll("a[data-r]"),function(a){
      a.onclick=function(){
        var rule=a.getAttribute("data-r");
        twice(a,"×",async function(){
          hide("exErr");hide("exOk");
          try{ await act("ban_exempt_remove",{rule:rule}); box("exOk","已移除规则 "+rule,"ok"); loadExempts(); }
          catch(e){ box("exErr",errText(e)); }
        });
      };
    });
  }catch(e){ box("exErr",errText(e)); }
}

document.getElementById("exBtn").onclick=async function(){
  var input=document.getElementById("exInput");
  var rule=input.value.trim();
  if(!rule){ box("exErr","请填写 IP 或 CIDR 网段"); return; }
  hide("exErr");hide("exOk");
  try{
    await act("ban_exempt_add",{rule:rule});
    input.value="";
    box("exOk","已添加规则 "+rule,"ok");
    loadExempts();
  }catch(e){ box("exErr",errText(e)); }
};

async function loadBans(){
  hide("banErr");
  var d;
  try{ d=await call("admin.bans"); }
  catch(e){ box("banErr",errText(e)); return; }
  var tb=document.getElementById("banTb");
  if(!d.items||!d.items.length){ tb.innerHTML="<tr><td colspan='5' class='empty'>没有生效中的封禁</td></tr>"; return; }
  tb.innerHTML=d.items.map(function(b){
    var who=esc(b.names)+(b.xuid?"<div class='muted mono'>"+esc(b.xuid)+"</div>":"");
    return "<tr><td>"+who+"</td><td>"+esc(b.reason)+"</td>"
      +"<td>"+(b.permanent?"永久":esc(b.expireAt||""))+"</td>"
      +"<td class='mono muted'>"+esc(b.ips||"-")+"</td>"
      +"<td><button class='mini' data-id='"+esc(b.id)+"'>解封</button></td></tr>";
  }).join("");
  Array.prototype.forEach.call(tb.querySelectorAll("button[data-id]"),function(btn){
    btn.onclick=function(){ twice(btn,"解封",function(){ unban(btn.getAttribute("data-id")); }); };
  });
}

async function unban(id){
  hide("banOk");
  try{ await act("ban_unban",{id:id}); box("banOk","已解除封禁","ok"); loadBans(); }
  catch(e){ box("banErr",errText(e)); }
}

document.getElementById("banBtn").onclick=function(){
  var btn=this;
  twice(btn,"封禁",async function(){
    hide("banOk");hide("banErr");
    var name=document.getElementById("banName").value.trim();
    var daysRaw=document.getElementById("banDays").value.trim();
    var days=daysRaw===""?0:parseInt(daysRaw,10);
    var reason=document.getElementById("banReason").value.trim();
    if(!name){ box("banErr","请填写玩家名"); return; }
    if(isNaN(days)||days<0){ box("banErr","天数需为 0 (永久) 或正整数"); return; }
    try{
      await act("ban_add",{name:name,days:days,reason:reason});
      box("banOk","已封禁 "+name,"ok");
      document.getElementById("banName").value="";
      loadBans();
    }catch(e){ box("banErr",errText(e)); }
  });
};

var curPlayerDetail="";
async function openPlayerDetail(name){
  curPlayerDetail=name;
  var boxEl=document.getElementById("pDetail");
  boxEl.style.display="block";
  boxEl.innerHTML="<div class='muted'>加载玩家详情中…</div>";
  try{
    var d=await call("admin.player_detail",{query:{name:name}});
    var statusPill=d.online?"<span class='pill'>在线</span>":"<span class='pill'>离线</span>";
    var banPill=d.banned?"<span class='pill' style='background:#5f2323'>封禁中</span>":"";
    var notesHtml=(d.notes&&d.notes.length)?d.notes.map(function(n,idx){
      return "<div style='padding:6px 0;border-bottom:1px solid var(--line,#232c38);display:flex;justify-content:space-between;gap:8px'>"
        +"<div><div>"+esc(n.text)+"</div><div class='muted' style='font-size:12px'>"+esc(n.time)+" · "+esc(n.operator)+"</div></div>"
        +"<button class='mini' data-nidx='"+idx+"'>删除</button></div>";
    }).join(""):"<div class='muted'>暂无管理员备注</div>";
    var histHtml=(d.banHistory&&d.banHistory.length)?d.banHistory.slice(0,5).map(function(h){
      return "<div class='muted' style='font-size:12px'>["+esc(h.action)+"] "+esc(h.time)+" · "+esc(h.operator)+" · "+(h.days?esc(h.days)+"天":"永久")+" · "+esc(h.reason||"无")+"</div>";
    }).join(""):"<div class='muted'>无历史记录</div>";
    boxEl.innerHTML="<div class='bar' style='justify-content:space-between'>"
      +"<div><b>"+esc(d.name)+"</b> "+statusPill+banPill+"</div>"
      +"<div><button class='mini' id='pdBanGo'>去封禁</button></div></div>"
      +"<div class='dl' style='margin-bottom:12px'>"
      +"<div class='k'>注册时间</div><div>"+esc(d.registerAt||"未知")+"</div>"
      +"<div class='k'>累计在线</div><div>"+num(d.onlineMinutes)+" 分钟 (登录 "+num(d.loginCount)+" 次)</div>"
      +"<div class='k'>最后上线</div><div>"+esc(d.lastOnlineAt||"-")+"</div>"
      +"<div class='k'>最后设备</div><div>"+esc(d.lastOs||"未知")+"</div>"
      +"<div class='k'>当前余额</div><div>"+num(d.balance)+" ("+esc(d.economy)+")</div>"
      +"<div class='k'>家园数量</div><div>"+num(d.homeCount)+" 个 (公开 "+num(d.publicHomeCount)+" 个)</div>"
      +"<div class='k'>关联账号</div><div>同公网 IP "+num(d.altIpCount)+" 个 / 同设备 "+num(d.altCidCount)+" 个</div>"
      +"<div class='k'>封禁状态</div><div>"+(d.banned?esc((d.banReason||"无理由")+" · 到期 "+(d.banExpireAt||"永久")):"正常")+"</div>"
      +"<div class='k'>曾用名</div><div>"+((d.historyNames&&d.historyNames.length)?esc(d.historyNames.join(" / ")):"无")+"</div>"
      +"</div>"
      +"<div style='font-weight:500;margin:8px 0 6px'>管理员备注</div>"
      +"<div class='bar'><input id='pdNoteIn' placeholder='输入备注（最多200字）' style='flex:1;min-width:160px'><button class='primary' id='pdNoteBtn'>添加备注</button></div>"
      +"<div id='pdNotesWrap' style='margin-bottom:10px'>"+notesHtml+"</div>"
      +"<div class='err' id='pdErr' style='display:none'></div><div class='ok' id='pdOk' style='display:none'></div>"
      +"<div style='font-weight:500;margin:10px 0 4px'>最近处罚历史</div>"+histHtml;

    document.getElementById("pdBanGo").onclick=function(){
      document.getElementById("banName").value=d.name;
      show("bans");
    };
    document.getElementById("pdNoteBtn").onclick=async function(){
      var txt=document.getElementById("pdNoteIn").value.trim();
      if(!txt){ box("pdErr","请填写备注内容"); return; }
      hide("pdErr");hide("pdOk");
      try{ await act("player_note_add",{name:d.name,text:txt}); openPlayerDetail(d.name); }
      catch(e){ box("pdErr",errText(e)); }
    };
    Array.prototype.forEach.call(boxEl.querySelectorAll("button[data-nidx]"),function(b){
      b.onclick=function(){
        var idx=parseInt(b.getAttribute("data-nidx"),10);
        twice(b,"删除",async function(){
          hide("pdErr");hide("pdOk");
          try{ await act("player_note_remove",{name:d.name,index:idx}); openPlayerDetail(d.name); }
          catch(e){ box("pdErr",errText(e)); }
        });
      };
    });
  }catch(e){
    boxEl.innerHTML="<div class='err'>"+esc(errText(e))+"</div>";
  }
}

document.getElementById("pBtn").onclick=async function(){
  hide("pErr");
  document.getElementById("pDetail").style.display="none";
  var q=document.getElementById("pq").value.trim();
  var tb=document.getElementById("pTb");
  try{
    var d=await call("admin.players",{query:{q:q}});
    document.getElementById("pTip").textContent=d.truncated?"结果较多，只显示前 20 条":"";
    if(d.message){ tb.innerHTML="<tr><td colspan='5' class='empty'>"+esc(d.message)+"</td></tr>"; return; }
    if(!d.items||!d.items.length){ tb.innerHTML="<tr><td colspan='5' class='empty'>没有匹配的玩家</td></tr>"; return; }
    tb.innerHTML=d.items.map(function(p){
      var hist=(p.historyNames&&p.historyNames.length)?"<div class='muted'>曾用名 "+esc(p.historyNames.join(" / "))+"</div>":"";
      var tags=(p.online?" <span class='pill'>在线</span>":"")+(p.banned?" <span class='pill' style='background:#5f2323'>封禁</span>":"");
      var extra=(p.lastOs?esc(p.lastOs):"未知")+" · 备注 "+num(p.notesCount||0);
      return "<tr><td>"+esc(p.name)+tags+hist+"</td><td class='n'>"+num(p.onlineMinutes)+" 分钟</td>"
        +"<td class='muted'>"+esc(p.lastOnlineAt||"-")+"</td><td class='muted'>"+extra+"</td>"
        +"<td><button class='mini' data-pname='"+esc(p.name)+"'>详情</button></td></tr>";
    }).join("");
    Array.prototype.forEach.call(tb.querySelectorAll("button[data-pname]"),function(b){
      b.onclick=function(){ openPlayerDetail(b.getAttribute("data-pname")); };
    });
  }catch(e){ box("pErr",errText(e)); }
};

async function loadAudit(){
  hide("auErr");
  var date=document.getElementById("auDate").value;
  var ev=document.getElementById("auEvent").value;
  var kw=document.getElementById("auKw").value.trim();
  var tb=document.getElementById("auTb");
  try{
    var d=await call("admin.audit",{query:{date:date,event:ev,keyword:kw}});
    var sel=document.getElementById("auDate");
    if(sel.options.length!==d.dates.length||(sel.options[0]&&sel.options[0].value!==d.dates[0])){
      sel.innerHTML=d.dates.map(function(x){return "<option value='"+esc(x)+"'>"+esc(x)+"</option>";}).join("");
      sel.value=d.date;
    }
    var evSel=document.getElementById("auEvent");
    if(d.events&&evSel.options.length<=1){
      Object.keys(d.events).sort().forEach(function(k){
        var o=document.createElement("option");o.value=k;o.textContent=k+" ("+d.events[k]+")";evSel.appendChild(o);
      });
    }
    document.getElementById("auTip").textContent="共 "+d.total+" 条"+(d.truncated?"，只显示最近 300 条":"")+(d.total?"；日志每 5 秒落盘一次":"");
    if(!d.items.length){ tb.innerHTML="<tr><td colspan='4' class='empty'>这一天没有记录</td></tr>"; return; }
    tb.innerHTML=d.items.map(function(r){
      return "<tr><td class='mono'>"+esc(r.time)+"</td><td>"+esc(r.player)+"</td>"
        +"<td><span class='pill'>"+esc(r.event)+"</span></td><td class='muted'>"+esc(r.data)+"</td></tr>";
    }).join("");
  }catch(e){ box("auErr",errText(e)); }
}
document.getElementById("auBtn").onclick=loadAudit;
document.getElementById("auDate").onchange=loadAudit;
document.getElementById("auEvent").onchange=loadAudit;
document.getElementById("auKw").oninput=function(){clearTimeout(window.__wt);window.__wt=setTimeout(loadAudit,300);};

async function loadNotice(){
  hide("ntErr");hide("ntOk");
  try{
    var d=await call("notice.get");
    document.getElementById("ntText").value=(d.raw!==undefined?d.raw:d.content)||"";
    document.getElementById("ntInfo").textContent=((d.raw!==undefined?d.raw:d.content)||"").length+" 个字符";
  }catch(e){ box("ntErr",errText(e)); }
}
document.getElementById("ntBtn").onclick=async function(){
  var btn=this;btn.disabled=true;hide("ntErr");hide("ntOk");
  var text=document.getElementById("ntText").value;
  try{
    await act("notice_set",{content:text});
    box("ntOk","公告已保存，玩家下次进服或查看公告时生效","ok");
    document.getElementById("ntInfo").textContent=text.length+" 个字符";
  }catch(e){ box("ntErr",errText(e)); }
  btn.disabled=false;
};

async function loadWords(){
  hide("wfErr");hide("wfOk");
  try{
    var d=await call("admin.words");
    var wrap=document.getElementById("wfList");
    if(!d.words||!d.words.length){ wrap.innerHTML="<span class='muted'>词库为空</span>"; }
    else{
      wrap.innerHTML=d.words.map(function(w){
        return "<span class='pill'>"+esc(w)+"<a data-w='"+esc(w)+"'>×</a></span>";
      }).join("");
      Array.prototype.forEach.call(wrap.querySelectorAll("a[data-w]"),function(a){
        a.onclick=function(){ removeWord(a.getAttribute("data-w")); };
      });
    }
    document.getElementById("wfTip").textContent=d.enabled?"敏感词过滤已启用":"敏感词过滤已在配置中关闭";
  }catch(e){ box("wfErr",errText(e)); }
}
document.getElementById("wfBtn").onclick=async function(){
  var input=document.getElementById("wfInput");
  var word=input.value.trim();
  if(!word)return;
  hide("wfErr");hide("wfOk");
  try{ await act("wordfilter_add",{word:word}); input.value=""; box("wfOk","已添加","ok"); loadWords(); }
  catch(e){ box("wfErr",errText(e)); }
};
async function removeWord(word){
  hide("wfErr");hide("wfOk");
  try{ await act("wordfilter_remove",{word:word}); box("wfOk","已删除","ok"); loadWords(); }
  catch(e){ box("wfErr",errText(e)); }
}

show("bans");
`;

function whPages() {
    if (whPageCache) return whPageCache;
    whPageCache = [
        {
            name: "homes", title: "公开家园",
            html: whShell("公开家园", "玩家发布的公开家园，按到期时间排序；坐标仅供导航参考。", WH_BODY_HOMES, WH_SCRIPT_HOMES)
        },
        {
            name: "prices", title: "服务价目表",
            html: whShell("服务价目表", "按你今天的已用次数算出的下一次费用，每次使用后价格会上浮。", WH_BODY_PRICES, WH_SCRIPT_PRICES)
        },
        {
            name: "me", title: "我的档案",
            html: whShell("我的档案", "你在本服的注册信息与游戏数据。", WH_BODY_ME, WH_SCRIPT_ME)
        },
        {
            name: "notice", title: "公告",
            html: whShell("服务器公告", "进服时也会弹窗提示的同一份内容。", WH_BODY_NOTICE, WH_SCRIPT_NOTICE)
        },
        {
            name: "admin", title: "管理面板",
            html: whShell("管理面板", "封禁、玩家检索、审计日志、公告与敏感词。所有改动都会记入审计。", WH_BODY_ADMIN, WH_SCRIPT_ADMIN)
        }
    ];
    return whPageCache;
}

function whPushPages() {
    let pages = whPages();
    let ok = true;
    for (let page of pages) {
        if (!whCall("page", WH_NS, page.name, page.title, page.html)) ok = false;
    }
    return ok;
}

function whMeta() {
    return {
        ns: WH_NS,
        name: "基础生存",
        version: VERSION.join("."),
        description: "公开家园、服务价目、个人档案、公告与管理面板",
        icon: "hub",
        scopes: ["rpc"],
        menus: [
            { path: "homes", title: "公开家园", icon: "home", role: "player", sort: 10, page: "homes" },
            { path: "prices", title: "价目表", icon: "gauge", role: "player", sort: 20, page: "prices" },
            { path: "me", title: "我的档案", icon: "user", role: "player", sort: 30, page: "me" },
            { path: "notice", title: "公告", icon: "bell", role: "player", sort: 40, page: "notice" },
            { path: "admin", title: "管理面板", icon: "shield", role: "admin", sort: 90, page: "admin" }
        ],
        actions: [
            { name: "notice_set", title: "修改公告", role: "admin", params: { content: "string" } },
            { name: "ban_add", title: "封禁玩家", role: "admin", params: { name: "string", days: "number", reason: "string" } },
            { name: "ban_unban", title: "解除封禁", role: "admin", params: { id: "string" } },
            { name: "ban_exempt_add", title: "添加排除IP", role: "admin", params: { rule: "string" } },
            { name: "ban_exempt_remove", title: "删除排除IP", role: "admin", params: { rule: "string" } },
            { name: "player_note_add", title: "添加玩家备注", role: "admin", params: { name: "string", text: "string" } },
            { name: "player_note_remove", title: "删除玩家备注", role: "admin", params: { name: "string", index: "number" } },
            { name: "wordfilter_add", title: "添加敏感词", role: "admin", params: { word: "string" } },
            { name: "wordfilter_remove", title: "删除敏感词", role: "admin", params: { word: "string" } }
        ]
    };
}

function whRegister() {
    if (whRegistered) return true;
    if (!ll.hasExported(WH_PLATFORM, "register")) return false;

    let raw = whCall("register", JSON.stringify(whMeta()));
    let res = null;
    try {
        res = raw ? JSON.parse(raw) : null;
    } catch (e) {
        res = null;
    }
    if (!res || !res.ok) {
        logger.error("[WebHub] 注册失败：" + (res ? res.error : String(raw)));
        return false;
    }

    if (!whPushPages()) {
        logger.warn("[WebHub] 页面推送失败：" + (whCall("lastError") || "原因未知"));
        return false;
    }

    if (!whDispatchBound) {
        ll.exports(whDispatch, WH_NS, WH_DISPATCH_EXPORT);
        whDispatchBound = true;
    }

    whRegistered = true;
    logger.info("[WebHub] 已接入网页平台（" + whPages().length + " 个页面，管理动作" + (whCfg().allowAdminActions ? "已开启" : "已关闭") + "）");
    return true;
}

function whStart() {
    if (!whCfg().enabled) {
        logger.info("[WebHub] 网页接入已在配置中关闭");
        return;
    }
    if (whRegister()) return;
    if (whRetryTimer !== null) return;

    whRetryTimer = setInterval(() => {
        whRetryCount++;
        if (whRegister() || whRetryCount >= WH_RETRY_LIMIT) {
            clearInterval(whRetryTimer);
            whRetryTimer = null;
            if (!whRegistered) {
                logger.warn("[WebHub] 重试 " + whRetryCount + " 次仍未接入：请确认 WebHub 已安装并启用；不需要网页功能可在 config.json 把 webhub.enabled 设为 false");
            }
        }
    }, WH_RETRY_INTERVAL_MS);
}
