// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Base64} from "@openzeppelin/contracts/utils/Base64.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";

/**
 * @title Secret Isles (เกาะลับสมบัติ)
 * @notice Island survival game on KUB Chain.
 *  - Treasures and secret quests found in the game are claimed on-chain as Relic NFTs (fully on-chain SVG).
 *  - The first explorer in the world to find each treasure is recorded forever and scores double.
 *  - USDT: a ferry ticket to the Cursed Isle and paid revives feed the Treasure Pot. The first explorer to claim
 *    the legendary treasure wins 80% of the pot.
 *  - Solana: explorers link a Phantom wallet (ed25519 signature stored on KUB, verifiable by anyone) to unlock the
 *    Solana Isle treasure and receive a cross-chain relic.
 */
contract SecretIsles is ERC721, Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;
    using Strings for uint256;

    IERC20 public immutable usdt;
    uint96 public ticketPrice;   // USDT (6 decimals)
    uint96 public revivePrice;
    uint128 public pot;
    uint16 public constant LEGEND_BPS = 8000;

    // kind: 0 treasure, 1 quest seal, 2 legendary treasure, 3 cross-chain relic (Solana link)
    struct Spot {
        bytes32 codeHash;   // keccak256(abi.encodePacked(address(this), id, code))
        uint8 kind;
        uint8 rarity;       // 0 common, 1 rare, 2 epic, 3 legendary
        uint16 points;
        uint8 island;
        bool needSolana;
        bool needTicket;
        bool exists;
        address first;
        uint32 finds;
        string name;
    }

    struct Relic { uint16 spot; uint8 kind; uint8 rarity; uint8 island; bool first; uint64 at; }

    mapping(uint16 => Spot) private _spots;
    uint16[] private _spotIds;
    mapping(address => mapping(uint16 => bool)) public found;
    mapping(address => uint32) public score;
    mapping(address => uint16) public foundCount;
    mapping(address => uint16) public firstCount;
    mapping(address => bool) public hasTicket;
    mapping(address => uint32) public revives;
    mapping(address => string) public solanaOf;
    mapping(address => bytes) public solanaSigOf;
    bool public legendPaid;
    address public legendWinner;

    mapping(uint256 => Relic) public relics;
    uint256 public nextRelicId = 1;
    address[] private _leaders;

    event SpotAdded(uint16 indexed id, uint8 kind, uint8 rarity, uint8 island, string name);
    event Found(address indexed explorer, uint16 indexed spot, uint256 relicId, bool first, uint32 points);
    event TicketBought(address indexed explorer, uint96 price);
    event Revived(address indexed explorer, uint32 count, uint96 price);
    event LegendWon(address indexed explorer, uint256 amount);
    event SolanaLinked(address indexed explorer, string solana, bytes signature);
    event PotSeeded(address indexed from, uint128 amount);

    constructor(address usdt_, uint96 ticketPrice_, uint96 revivePrice_)
        ERC721("Secret Isles Relic", "RELIC") Ownable(msg.sender)
    {
        require(usdt_ != address(0), "usdt");
        usdt = IERC20(usdt_);
        ticketPrice = ticketPrice_;
        revivePrice = revivePrice_;
    }

    // ------------------------------------------------------------------ admin

    struct SpotInput {
        uint16 id; bytes32 codeHash; uint8 kind; uint8 rarity; uint16 points; uint8 island;
        bool needSolana; bool needTicket; string name;
    }

    function addSpots(SpotInput[] calldata list) external onlyOwner {
        for (uint256 i = 0; i < list.length; i++) {
            SpotInput calldata x = list[i];
            Spot storage s = _spots[x.id];
            require(!s.exists, "exists");
            require(x.kind <= 2 && x.rarity <= 3, "kind");
            s.codeHash = x.codeHash;
            s.kind = x.kind;
            s.rarity = x.rarity;
            s.points = x.points;
            s.island = x.island;
            s.needSolana = x.needSolana;
            s.needTicket = x.needTicket;
            s.exists = true;
            s.name = x.name;
            _spotIds.push(x.id);
            emit SpotAdded(x.id, x.kind, x.rarity, x.island, x.name);
        }
    }

    function setPrices(uint96 ticket, uint96 revive_) external onlyOwner { ticketPrice = ticket; revivePrice = revive_; }

    function seedPot(uint128 amount) external {
        usdt.safeTransferFrom(msg.sender, address(this), amount);
        pot += amount;
        emit PotSeeded(msg.sender, amount);
    }

    // ------------------------------------------------------------------ explorers

    /// Claim treasures / quest seals found in the game. Codes are revealed in-game when the spot is found.
    function claim(uint16[] calldata ids, string[] calldata codes) external nonReentrant {
        require(ids.length == codes.length && ids.length > 0 && ids.length <= 20, "len");
        for (uint256 i = 0; i < ids.length; i++) _claim(ids[i], codes[i]);
    }

    function buyTicket() external nonReentrant {
        require(!hasTicket[msg.sender], "already has ticket");
        hasTicket[msg.sender] = true;
        if (ticketPrice > 0) {
            usdt.safeTransferFrom(msg.sender, address(this), ticketPrice);
            pot += ticketPrice;
        }
        emit TicketBought(msg.sender, ticketPrice);
    }

    function revive() external nonReentrant {
        uint32 n = ++revives[msg.sender];
        if (revivePrice > 0) {
            usdt.safeTransferFrom(msg.sender, address(this), revivePrice);
            pot += revivePrice;
        }
        emit Revived(msg.sender, n, revivePrice);
    }

    /// `signature` = Phantom ed25519 signature (64 bytes) over
    /// "Secret Isles: link KUB <0xaddress> to Solana <base58>". Stored on-chain so anyone can verify it.
    function linkSolana(string calldata solana, bytes calldata signature) external {
        uint256 len = bytes(solana).length;
        require(len >= 32 && len <= 44, "solana address");
        require(signature.length == 64, "signature");
        bool firstLink = bytes(solanaOf[msg.sender]).length == 0;
        solanaOf[msg.sender] = solana;
        solanaSigOf[msg.sender] = signature;
        emit SolanaLinked(msg.sender, solana, signature);
        if (firstLink) _mintRelic(msg.sender, Relic(0, 3, 2, 5, false, uint64(block.timestamp)));
    }

    // ------------------------------------------------------------------ views

    function spotCount() external view returns (uint256) { return _spotIds.length; }

    function getSpot(uint16 id) external view returns (Spot memory) { return _spots[id]; }

    function allSpots() external view returns (uint16[] memory ids, Spot[] memory spots) {
        uint256 n = _spotIds.length;
        ids = _spotIds;
        spots = new Spot[](n);
        for (uint256 i = 0; i < n; i++) spots[i] = _spots[_spotIds[i]];
    }

    function explorer(address who) external view returns (
        uint32 score_, uint16 found_, uint16 firsts, bool ticket, uint32 revives_, string memory solana, uint256 relicCount
    ) {
        return (score[who], foundCount[who], firstCount[who], hasTicket[who], revives[who], solanaOf[who], balanceOf(who));
    }

    function foundMask(address who) external view returns (uint16[] memory ids) {
        uint256 n;
        for (uint256 i = 0; i < _spotIds.length; i++) if (found[who][_spotIds[i]]) n++;
        ids = new uint16[](n);
        uint256 k;
        for (uint256 i = 0; i < _spotIds.length; i++) if (found[who][_spotIds[i]]) ids[k++] = _spotIds[i];
    }

    function leaderboard() external view returns (address[] memory who, uint32[] memory scores, uint16[] memory counts) {
        uint256 n = _leaders.length;
        who = new address[](n);
        scores = new uint32[](n);
        counts = new uint16[](n);
        for (uint256 i = 0; i < n; i++) {
            who[i] = _leaders[i];
            scores[i] = score[_leaders[i]];
            counts[i] = foundCount[_leaders[i]];
        }
    }

    function relicsOf(address who) external view returns (uint256[] memory ids, Relic[] memory list) {
        uint256 bal = balanceOf(who);
        ids = new uint256[](bal);
        list = new Relic[](bal);
        uint256 k;
        for (uint256 t = 1; t < nextRelicId && k < bal; t++) {
            if (_ownerOf(t) == who) { ids[k] = t; list[k] = relics[t]; k++; }
        }
    }

    // ------------------------------------------------------------------ relic art

    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        _requireOwned(tokenId);
        Relic memory r = relics[tokenId];
        string memory name = r.kind == 3 ? "Cross-chain Compass" : _spots[r.spot].name;
        string[4] memory rar = ["Common", "Rare", "Epic", "Legendary"];
        string[4] memory col = ["#c8b68a", "#4cc9f0", "#c77dff", "#ffd60a"];
        string[4] memory kindName = ["Treasure", "Quest Seal", "Legendary Treasure", "Cross-chain Relic"];
        string memory icon = r.kind == 1
            ? '<path d="M200 110l60 35v70l-60 35-60-35v-70z" fill="none" stroke-width="12" stroke="'
            : '<path d="M130 175h140v80H130zM130 175q70-70 140 0" fill="none" stroke-width="12" stroke="';
        string memory svg = string.concat(
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs><radialGradient id="g"><stop offset="0" stop-color="#1b6f8a"/><stop offset="1" stop-color="#062a3a"/></radialGradient></defs>',
            '<rect width="400" height="400" fill="url(#g)"/><ellipse cx="200" cy="300" rx="150" ry="34" fill="#e9d8a6" opacity=".9"/>',
            icon, col[r.rarity], '"/>',
            r.first ? '<text x="200" y="70" font-family="Georgia,serif" font-size="24" fill="#ffd60a" text-anchor="middle">FIRST DISCOVERY</text>' : '',
            '<text x="200" y="350" font-family="Georgia,serif" font-size="22" fill="#fff" text-anchor="middle">', name, '</text>',
            '<text x="200" y="378" font-family="Georgia,serif" font-size="15" fill="', col[r.rarity], '" text-anchor="middle">', rar[r.rarity], ' ', kindName[r.kind], '</text></svg>'
        );
        string memory json = string.concat(
            '{"name":"', name, ' #', tokenId.toString(),
            '","description":"Relic found in Secret Isles, an island survival game on KUB Chain.","attributes":[{"trait_type":"Rarity","value":"',
            rar[r.rarity], '"},{"trait_type":"Kind","value":"', kindName[r.kind], '"},{"trait_type":"Island","value":',
            uint256(r.island).toString(), '},{"trait_type":"First discovery","value":"', r.first ? "yes" : "no",
            '"}],"image":"data:image/svg+xml;base64,', Base64.encode(bytes(svg)), '"}'
        );
        return string.concat("data:application/json;base64,", Base64.encode(bytes(json)));
    }

    // ------------------------------------------------------------------ internal

    function _claim(uint16 id, string calldata code) internal {
        Spot storage s = _spots[id];
        require(s.exists, "unknown spot");
        require(!found[msg.sender][id], "already found");
        require(keccak256(abi.encodePacked(address(this), id, code)) == s.codeHash, "wrong code");
        if (s.needSolana) require(bytes(solanaOf[msg.sender]).length > 0, "link Solana first");
        if (s.needTicket) require(hasTicket[msg.sender], "ferry ticket required");

        found[msg.sender][id] = true;
        s.finds++;
        bool first = s.first == address(0);
        if (first) { s.first = msg.sender; firstCount[msg.sender]++; }
        uint32 pts = first ? uint32(s.points) * 2 : s.points;
        score[msg.sender] += pts;
        foundCount[msg.sender]++;
        uint256 rid = _mintRelic(msg.sender, Relic(id, s.kind, s.rarity, s.island, first, uint64(block.timestamp)));
        _updateLeaders(msg.sender);
        emit Found(msg.sender, id, rid, first, pts);

        if (s.kind == 2 && !legendPaid && pot > 0) {
            legendPaid = true;
            legendWinner = msg.sender;
            uint256 amount = (uint256(pot) * LEGEND_BPS) / 10000;
            pot -= uint128(amount);
            usdt.safeTransfer(msg.sender, amount);
            emit LegendWon(msg.sender, amount);
        }
    }

    function _mintRelic(address to, Relic memory r) internal returns (uint256 id) {
        id = nextRelicId++;
        relics[id] = r;
        _mint(to, id);
    }

    function _updateLeaders(address who) internal {
        bool inList;
        for (uint256 i = 0; i < _leaders.length; i++) if (_leaders[i] == who) { inList = true; break; }
        if (!inList) {
            if (_leaders.length < 10) _leaders.push(who);
            else if (score[who] > score[_leaders[9]]) _leaders[9] = who;
            else return;
        }
        for (uint256 i = 1; i < _leaders.length; i++) {
            address x = _leaders[i];
            uint256 j = i;
            while (j > 0 && score[_leaders[j - 1]] < score[x]) { _leaders[j] = _leaders[j - 1]; j--; }
            _leaders[j] = x;
        }
    }
}
